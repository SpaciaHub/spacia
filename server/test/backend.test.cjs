const { test } = require('node:test')
const assert = require('node:assert/strict')
const { randomUUID, createHmac } = require('node:crypto')
const { spawn } = require('node:child_process')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { once } = require('node:events')
const mongoose = require('mongoose')
const User = require('../src/models/User').default
const Listing = require('../src/models/Listing').default
const Reservation = require('../src/models/Reservation').default
const Payment = require('../src/models/Payment').default
const auth = require('../src/controllers/auth.controller')
const listings = require('../src/controllers/listings.controller')
const payments = require('../src/controllers/payments.controller')
const reservations = require('../src/controllers/reservations.controller')
const { enoughPhotos } = require('../src/services/publication')
const { settle, startPayout, startRefund } = require('../src/services/settlement')
const photos = Array.from({ length: 5 }, (_, i) => 'https://example.invalid/' + i)
const response = () => ({
  code: 200, status(n) { this.code = n; return this },
  json(data) { this.data = data; return this }, sendStatus(n) { this.code = n },
})
const success = data => Response.json({ status: true, data })
const account = role => ({
  role, email: randomUUID() + '@example.invalid', password: randomUUID(), full_name: 'Test', phone: '00000000000',
})
process.env.PAYSTACK_SECRET_KEY = randomUUID()
process.env.JWT_SECRET = randomUUID()
global.fetch = async () => { throw new Error('Unexpected network access') }

test('minimum distinct media and public signup guards', async () => {
  assert.ok(enoughPhotos(photos))
  assert.equal(enoughPhotos([...photos.slice(0, 4), photos[0] + '?copy=1']), false)
  assert.equal(enoughPhotos(photos.slice(1)), false)
  assert.equal((await auth.signup({ body: account('admin') }, response())).code, 400)
  assert.equal((await auth.resetPassword({ body: {} }, response())).code, 400)
})

test('timeouts reuse reference and recipient, queued refund stays processing', async t => {
  const updates = []
  t.mock.method(Reservation, 'updateOne', async (...args) => updates.push(args))
  const payout = { _id: 'test', status: 'released', ...startPayout('recipient'), landlord_amount: 5000 }
  const sent = []
  global.fetch = async (url, options) => {
    if (!options.body) return Response.json({ status: false }, { status: 404 })
    sent.push(JSON.parse(options.body))
    if (sent.length === 1) throw new Error('timeout')
    return success({ ...sent[1], status: 'success', currency: 'NGN' })
  }
  await settle(payout, true)
  assert.equal(updates.length, 0)
  await settle(payout)
  assert.deepEqual(sent[0], sent[1])
  assert.equal(updates[0][1].$set.payout_status, 'paid')
  const refund = { _id: 'test', ...startRefund(), deposit_amount: 10000, reference: 'sample' }
  const data = { reference: refund.refund_reference, amount: 1000000, currency: 'NGN' }
  global.fetch = async () => success({ ...data, status: 'pending' })
  await settle(refund, true)
  assert.equal(updates.length, 1)
  global.fetch = async () => success([{ ...data, status: 'processed' }])
  await settle(refund)
  assert.equal(updates[1][1].$set.refund_status, 'done')
})

// Run a throwaway single-node replica set. Never read MONGO_URI or connect to Atlas.
test('reservation transactions, charge callbacks, publication and signup', {
  skip: !process.env.SPACIA_TEST_MONGOD && 'Set SPACIA_TEST_MONGOD to a mongod executable',
  timeout: 90000,
}, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'spacia-test-'))
  const port = 30000 + Math.floor(Math.random() * 25000)
  const uri = 'mongodb://127.0.0.1:' + port + '/spacia_test?directConnection=true'
  const child = spawn(process.env.SPACIA_TEST_MONGOD, ['--dbpath', dir, '--bind_ip', '127.0.0.1',
    '--replSet', 'rsTest', '--port', String(port), '--oplogSize', '50'], { windowsHide: true })
  t.after(async () => {
    await mongoose.disconnect()
    if (child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit')
      child.kill()
      await exited
    }
    rmSync(dir, { recursive: true, force: true, maxRetries: 3 })
  })
  await new Promise((resolve, reject) => {
    child.stdout.on('data', b => { if (b.toString().includes('Waiting for connections')) resolve() })
    child.stderr.on('data', b => console.error(String(b)))
    child.once('error', reject)
    child.once('exit', code => reject(new Error('mongod exited ' + code)))
  })
  const client = await mongoose.mongo.MongoClient.connect(uri)
  try {
    const admin = client.db('admin')
    await admin.command({ replSetInitiate: { _id: 'rsTest', members: [{ _id: 0, host: '127.0.0.1:' + port }] } })
    while (!(await admin.command({ hello: 1 })).isWritablePrimary) await new Promise(resolve => setTimeout(resolve, 100))
  } finally { await client.close() }
  await mongoose.connect(uri)
  await Promise.all([User.init(), Listing.init(), Payment.init(), Reservation.init()])
  t.mock.method(require('../src/services/email.service'), 'sendVerificationEmail', async () => {})
  const student = account('student')
  const signup = response()
  delete process.env.JWT_SECRET
  await auth.signup({ body: student }, signup)
  assert.equal(signup.code, 500)
  assert.equal(await User.countDocuments(), 0)
  process.env.JWT_SECRET = randomUUID()
  await auth.signup({ body: student }, signup)
  assert.equal(signup.code, 201)
  const login = response()
  await auth.login({ body: student }, login)
  assert.ok(login.data.token)
  const user = login.data.user
  const { authenticate } = require('../src/middleware/auth')
  const credentials = { headers: { authorization: 'Bearer ' + login.data.token } }
  let accepted = false
  await authenticate(credentials, response(), () => { accepted = true })
  assert.ok(accepted)
  const reset = { body: { token: randomUUID(), password: randomUUID() } }
  await User.updateOne({ _id: user.id }, {
    password_reset_token: reset.body.token, password_reset_expires: new Date(Date.now() + 60000),
  })
  const resetResults = [response(), response()]
  await Promise.all(resetResults.map(res => auth.resetPassword(reset, res)))
  assert.deepEqual(resetResults.map(r => r.code).sort(), [200, 400])
  const denied = response()
  await authenticate(credentials, denied, () => assert.fail('old session was still valid'))
  assert.equal(denied.code, 401)
  const owner = await User.create({ ...account('agent'), payout_recipient_code: 'recipient' })
  const listing = await Listing.create({ landlord_id: owner._id, title: 'Room', address: 'Test', photos,
    property_type: 'single_room', nearest_university: 'Campus', price_per_year: 500000, distance_minutes: 3,
    rooms_available: 1, availability_date: new Date(), bathroom_type: 'private', furnishing: 'furnished',
    proof_verified: true, visited_by_spacia: true, status: 'pending' })
  const listing_id = listing._id
  const params = { id: listing.id }
  const agent = { id: owner.id, role: 'agent' }
  const hidden = response()
  await listings.getListing({ params }, hidden)
  assert.equal(hidden.code, 404)
  assert.equal((await payments.initializePayment({ user: agent, body: { listing_id } }, response())).code, 400)
  owner.verification_status = 'verified'
  await owner.save()
  const charge = 'spacia_' + randomUUID()
  await Payment.create({ listing_id, user_id: owner.id, reference: charge, amount: 10000 })
  global.fetch = async url => success({ reference: url.split('/').pop(), status: 'success', currency: 'NGN', amount: 1000000 })
  const body = { event: 'charge.success', data: { reference: charge } }
  const rawBody = Buffer.from(JSON.stringify(body))
  const headers = { 'x-paystack-signature': createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(rawBody).digest('hex') }
  await Promise.all([1, 2].map(() => payments.paystackWebhook({ body, rawBody, headers }, response())))
  assert.equal((await Listing.findById(listing_id)).status, 'active')
  const visible = response()
  await listings.getListing({ params }, visible)
  assert.equal(visible.code, 200)
  assert.equal(visible.data.landlord_id.phone, undefined)
  const outside = response()
  await listings.updateListing({ params, user: agent, body: { location: { lat: 51.5, lng: -0.12 } } }, outside)
  assert.equal(outside.code, 400)
  const pinned = response()
  await listings.updateListing({ params, user: agent, body: { location: { lat: 6.5158, lng: 3.3898 } } }, pinned)
  assert.equal(pinned.data.location.lat, 6.5158)
  assert.equal(pinned.data.proof_verified, true)
  assert.equal(pinned.data.visited_by_spacia, true)
  const unchanged = response()
  await listings.updateListing({ params, user: agent, body: { title: 'Room', location: { lat: 6.5158, lng: 3.3898 } } }, unchanged)
  assert.equal(unchanged.data.visited_by_spacia, true)
  const moved = response()
  await listings.updateListing({ params, user: agent, body: { location: { lat: 6.5172, lng: 3.3851 } } }, moved)
  assert.equal(moved.data.location.lng, 3.3851)
  assert.equal(moved.data.visited_by_spacia, false)
  const edit = response()
  await listings.updateListing({ params, user: agent, body: { photos: [...photos].reverse() } }, edit)
  assert.equal(edit.data.proof_verified, false)
  assert.equal(edit.data.visited_by_spacia, false)
  assert.equal(edit.data.price_per_year, 500000)
  const pending = await Reservation.create({ reference: 'secure_' + randomUUID(), listing_id, student_id: user.id,
    landlord_id: owner.id, deposit_amount: 10000, platform_fee: 5000, landlord_amount: 5000, expires_at: new Date() })
  const interruption = t.mock.method(Reservation.prototype, 'save', async () => { throw new Error('interrupted') })
  await assert.rejects(reservations.finalizeReservationPayment(pending.reference), /interrupted/)
  interruption.mock.restore()
  assert.equal((await Listing.findById(listing_id)).rooms_available, 1)
  assert.equal((await Reservation.findById(pending.id)).status, 'pending')
  await Promise.all([1, 2].map(() => reservations.finalizeReservationPayment(pending.reference)))
  assert.equal((await Listing.findById(listing_id)).rooms_available, 0)
  assert.equal((await Reservation.findById(pending.id)).status, 'held')
  const request = { user, params: { id: pending.id } }
  let transfers = 0
  global.fetch = async (_, opts) => {
    transfers++
    return success({ ...JSON.parse(opts.body), status: 'pending', currency: 'NGN' })
  }
  await Promise.all([1, 2].map(() => reservations.confirmMoveIn(request, response())))
  assert.equal(transfers, 1)
  const paid = await Reservation.findById(pending.id)
  assert.equal(paid.payout_status, 'processing')
  assert.equal((await reservations.refundReservation(request, response())).code, 409)
  global.fetch = async () => success({ reference: paid.payout_reference, amount: 500000, currency: 'NGN', status: 'success' })
  await Reservation.updateOne({ _id: pending.id }, { reconcile_at: new Date(0) })
  await payments.reconcilePayments()
  assert.equal((await Reservation.findById(pending.id)).payout_status, 'paid')

  // A second paid checkout loses the last room, then receives a queued refund.
  const late = await Reservation.create({ reference: 'secure_' + randomUUID(), listing_id,
    student_id: user.id, landlord_id: owner.id, deposit_amount: 10000, platform_fee: 5000,
    landlord_amount: 5000, expires_at: new Date(0) })
  let refunds = 0
  global.fetch = async (url, opts) => {
    if (url.includes('/transaction/verify/')) return success({
      reference: late.reference, amount: 1000000, currency: 'NGN', status: 'success',
    })
    refunds++
    return success({ ...JSON.parse(opts.body), status: 'pending', amount: 1000000, currency: 'NGN' })
  }
  const queued = await reservations.finalizeReservationPayment(late.reference)
  assert.equal(queued.status, 'refunding')
  assert.equal(queued.refund_status, 'processing')
  await reservations.finalizeReservationPayment(late.reference)
  assert.equal(refunds, 1)
  assert.equal((await Listing.findById(listing_id)).rooms_available, 0)
  global.fetch = async () => success([{ reference: queued.refund_reference, status: 'processed',
    amount: 1000000, currency: 'NGN' }])
  await Reservation.updateOne({ _id: late.id }, { reconcile_at: new Date(0) })
  await payments.reconcilePayments()
  assert.equal((await Reservation.findById(late.id)).status, 'refunded')

  const held = await Reservation.create({ reference: 'secure_' + randomUUID(), listing_id,
    student_id: user.id, landlord_id: owner.id, deposit_amount: 10000, platform_fee: 5000,
    landlord_amount: 5000, status: 'held', expires_at: new Date() })
  global.fetch = async () => { throw new Error('lost response') }
  const cancel = { user, params: { id: held.id } }
  await Promise.all([1, 2].map(() => reservations.refundReservation(cancel, response())))
  assert.equal((await Listing.findById(listing_id)).rooms_available, 1)
  const unfinished = await Reservation.findById(held.id)
  assert.equal(unfinished.status, 'refunding')
  assert.equal(unfinished.refund_status, 'processing')
  assert.equal((await reservations.retryRefund(cancel, response())).code, 409)
})
