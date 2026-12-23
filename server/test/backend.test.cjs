const localFetch = global.fetch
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

test('production email checks catch test senders and invalid link origins', t => {
  const { emailConfigIssues } = require('../src/services/email.service')
  const original = process.env
  process.env = { ...original, EMAIL_FROM: 'Spacia <onboarding@resend.dev>', CLIENT_URL: 'http://localhost:3001', RESEND_API_KEY: '' }
  t.after(() => { process.env = original })
  assert.deepEqual(emailConfigIssues(), ['RESEND_API_KEY', 'EMAIL_FROM', 'CLIENT_URL'])
  Object.assign(process.env, { RESEND_API_KEY: 're_' + randomUUID(), CLIENT_URL: 'https://spacia.life,https://www.spacia.life', EMAIL_FROM: 'Spacia <mail@spacia.life>' })
  assert.deepEqual(emailConfigIssues(), [])
})

test('verification and welcome emails use the branded template and correct web links', async t => {
  const email = require('../src/services/email.service')
  const env = process.env
  const previous = global.fetch
  t.after(() => { process.env = env; global.fetch = previous })
  process.env = { ...env, CLIENT_URL: 'https://spacia.life,https://www.spacia.life', EMAIL_FROM: 'mail@mail.spacia.life', RESEND_API_KEY: 're_test' }
  const messages = []
  global.fetch = async (_, options) => {
    messages.push(JSON.parse(options.body))
    return Response.json({ id: randomUUID() })
  }
  const token = randomUUID()
  await email.sendVerificationEmail('test@example.com', '<Test>', token)
  await email.sendWelcomeEmail('test@example.com', '<Test>', 'landlord')
  assert.equal(messages.length, 2)
  assert.ok(messages[0].html.includes('href="https://spacia.life/verify-email?token=' + token + '"'))
  assert.ok(messages[1].html.includes('href="https://spacia.life/dashboard/verify"'))
  for (const message of messages) {
    assert.match(message.html, /#ff5a2c/)
    assert.match(message.html, /&lt;Test&gt;/)
    assert.doesNotMatch(message.html, /<Test>/)
  }
})

test('lister checkboxes and ungrounded AI labels cannot raise ProofRank', () => {
  const { buildProofRank } = require('../src/utils/proofRank')
  const { photoAreas } = require('../src/utils/photoEvidence')
  const listing = { photos, availability_confirmed_at: new Date(), price_per_year: 500000, total_move_in_cost: 500000 }
  const base = buildProofRank(listing).score
  listing.room_proof = Object.fromEntries(photoAreas.map(key => [key, true]))
  listing.ai_proof = { provider: 'openai', detected: photoAreas }
  assert.equal(buildProofRank(listing).score, base)
  listing.ai_proof.evidence = [{ photo: 9, detected: photoAreas }]
  assert.equal(buildProofRank(listing).score, base)
  for (const [detected, points] of [
    [['bedroom'], 3], [['bathroom'], 3], [['kitchen'], 2], [['entrance'], 2],
    [['water_source'], 3], [['meter'], 2], [['bedroom', 'kitchen'], 5],
    [['bathroom', 'kitchen'], 5], [['bedroom', 'kitchen', 'bathroom'], 8], [photoAreas, 15],
  ]) {
    listing.ai_proof.evidence = [{ photo: 1, detected }, { photo: 2, detected }]
    assert.equal(buildProofRank(listing).score, base + points)
  }
  listing.ai_proof.provider = 'heuristic'
  assert.equal(buildProofRank(listing).score, base)
})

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
  const mailer = t.mock.method(require('../src/services/email.service'), 'sendVerificationEmail', async () => {})
  const student = account('student')
  const signup = response()
  delete process.env.JWT_SECRET
  await auth.signup({ body: student }, signup)
  assert.equal(signup.code, 500)
  assert.equal(await User.countDocuments(), 0)
  process.env.JWT_SECRET = randomUUID()
  await auth.signup({ body: student }, signup)
  assert.equal(signup.code, 201)
  assert.equal(signup.data.verification_email, 'accepted')
  const retryAccount = account('agent')
  mailer.mock.mockImplementationOnce(async () => { throw new Error('test rejection') })
  const retry = response()
  await auth.signup({ body: retryAccount }, retry)
  assert.equal(retry.code, 201)
  assert.equal(retry.data.verification_email, 'unconfirmed')
  assert.ok(retry.data.token)
  mailer.mock.mockImplementationOnce(async () => { throw new Error('test rejection') })
  assert.equal((await auth.resendVerification({ user: retry.data.user }, response())).code, 503)
  assert.equal((await auth.resendVerification({ user: retry.data.user }, response())).code, 200)
  assert.equal(await User.countDocuments({ email: retryAccount.email }), 1)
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

  await t.test('agent onboarding, pilot publication and student leads', async t => {
    const express = require('express')
    const app = express()
    app.use(express.json())
    for (const route of ['alerts', 'schools', 'verification', 'admin', 'listings', 'messages', 'viewings', 'auth', 'payments', 'reservations']) {
      app.use('/' + route, require('../src/routes/' + route + '.routes').default)
    }
    const http = app.listen(0, '127.0.0.1')
    await once(http, 'listening')
    t.after(() => http.close())
    const request = async (who, path, method = 'GET', body, expected = 200) => {
      const token = require('jsonwebtoken').sign({ id: who.id, version: who.version || 0 }, process.env.JWT_SECRET)
      const multipart = body instanceof FormData
      const res = await localFetch('http://127.0.0.1:' + http.address().port + path, {
        method, headers: { Authorization: 'Bearer ' + token, ...(!multipart && { 'Content-Type': 'application/json' }) },
        body: multipart ? body : JSON.stringify(body),
      })
      if (expected === null) return res
      assert.equal(res.status, expected, method + ' ' + path + ' returned ' + res.status)
      return res.json()
    }
    const studentUser = await User.findById(user.id)
    const visitor = { id: studentUser.id, version: studentUser.session_version }
    const actor = await User.create(account('agent'))
    const reviewer = await User.create(account('admin'))
    const initialSchools = await request(visitor, '/schools')
    assert.ok(initialSchools.some(s => s.code === 'FUTMINNA'))
    assert.ok(initialSchools.some(s => s.code === 'YABATECH'))
    assert.ok(initialSchools.some(s => s.code === 'LASU'))
    const school = { name: 'Example College of Education', city: 'Test Town' }
    await request(visitor, '/schools/requests', 'POST', school, 202)
    await request(actor, '/schools/requests', 'POST', school, 202)
    await request(actor, '/schools/review', 'GET', undefined, 403)
    const queue = await request(reviewer, '/schools/review')
    assert.equal(queue.pending.length, 1)
    const decision = { ...school, kind: 'College', code: 'EXCOE', status: 'approved' }
    const url = '/schools/review/' + queue.pending[0]._id
    await request(actor, url, 'PATCH', decision, 403)
    await request(reviewer, url, 'PATCH', { ...decision, code: 'UI' }, 409)
    await request(reviewer, url, 'PATCH', decision)
    await request(reviewer, url, 'PATCH', decision, 409)
    assert.ok((await request(visitor, '/schools')).some(s => s.code === 'EXCOE'))
    await request(actor, '/schools/interest/EXCOE', 'PUT', undefined, 403)
    await request(visitor, '/schools/interest/EXCOE', 'PUT')
    await request(visitor, '/schools/interest/EXCOE', 'PUT')
    assert.deepEqual((await request(reviewer, '/schools/review')).demand, [{ _id: 'EXCOE', count: 1 }])
    await request(visitor, '/schools/interest/EXCOE', 'DELETE')
    assert.deepEqual(await request(visitor, '/schools/interest'), [])
    const notices = []
    const email = require('../src/services/email.service')
    t.mock.method(email, 'notifyAccount', async (...args) => notices.push(args))
    t.mock.method(email, 'sendWelcomeEmail', async () => {})
    const verifyPath = token => '/auth/verify-email?token=' + token
    const expired = actor.email_verification_token = randomUUID()
    actor.email_verification_expires = new Date(0)
    await actor.save()
    await request(actor, verifyPath(expired), 'GET', undefined, 400)
    process.env.YOUVERIFY_API_KEY = 'test-only'
    const form = new FormData()
    form.append('nin', '01234567890')
    form.append('selfie', 'test')
    form.append('consent', 'yes')
    await request(actor, '/verification/submit', 'POST', form, 400)
    const bytes = Buffer.from('ffd8ff00', 'hex')
    form.append('documents', new Blob([bytes], { type: 'image/jpeg' }), 'proof.jpg')
    await request(visitor, '/verification/submit', 'POST', form, 403)
    await request(actor, '/verification/submit', 'POST', form, 403)
    await request(actor, '/auth/resend-verification', 'POST')
    const link = verifyPath((await User.findById(actor.id)).email_verification_token)
    const links = await Promise.all([1, 2].map(() => request(actor, link, 'GET', undefined, null)))
    assert.deepEqual(links.map(r => r.status).sort(), [200, 400])
    const verifiedEmail = await User.findById(actor.id)
    assert.equal(verifiedEmail.email_verified, true)
    assert.equal(verifiedEmail.email_verification_token, undefined)
    assert.equal((await request(actor, '/verification/status', 'GET')).email_verified, true)
    await request(actor, '/auth/resend-verification', 'POST', undefined, 409)
    global.fetch = async () => Response.json({ success: true, data: { faceData: { match: false } } })
    await request(actor, '/verification/submit', 'POST', form, 400)
    global.fetch = async () => Response.json({ success: true, data: { faceData: { match: true } } })
    const submitted = await request(actor, '/verification/submit', 'POST', form)
    assert.equal(submitted.verification_status, 'pending')
    const pendingUser = await User.findById(actor.id)
    assert.equal(pendingUser.nin, '*******7890')
    const docPath = '/verification/documents/' + pendingUser.verification_docs[0]
    assert.equal((await request(visitor, docPath, 'GET', undefined, null)).status, 404)
    const doc = await request(reviewer, docPath, 'GET', undefined, null)
    assert.match(doc.headers.get('cache-control'), /no-store/)
    assert.deepEqual(Buffer.from(await doc.arrayBuffer()), bytes)
    const decide = code => request(reviewer, '/admin/verifications/' + actor.id, 'PATCH', { status: 'verified' }, code)
    await decide(200)
    await decide(409)
    assert.equal(String((await User.findById(actor.id)).verification_reviewed_by), reviewer.id)

    const alerts = require('../src/services/room-alerts')
    const Alert = require('../src/models/RoomAlert').default
    const { SchoolInterest } = require('../src/models/School')
    await Alert.init()
    const mails = []
    const mailer = t.mock.method(email, 'sendRoomAlert', async (...args) => mails.push(args))
    const weekly = await User.create({ ...account('student'), email_verified: true })
    const muted = await User.create(account('student'))
    const instant = { maxRent: 500000, frequency: 'instant', roomType: 'single_room' }
    const prefs = '/alerts/preferences/UNILAG'
    await request(visitor, '/alerts/demand', 'GET', undefined, 403)
    await request(actor, '/alerts', 'GET', undefined, 403)
    for (const who of [visitor, weekly, muted]) await request(who, '/schools/interest/UNILAG', 'PUT')
    await request(muted, prefs, 'PATCH', instant, 403)
    await User.updateOne({ _id: visitor.id }, { email_verified: true })
    await request(visitor, prefs, 'PATCH', { ...instant, maxRent: -1 }, 400)
    await request(visitor, prefs, 'PATCH', { ...instant, frequency: 'daily' }, 400)
    await request(visitor, prefs, 'PATCH', instant)
    await request(weekly, prefs, 'PATCH', { ...instant, frequency: 'weekly' })
    assert.deepEqual(await request(actor, '/alerts/demand'), [{ code: 'UNILAG', students: 3 }])
    const room = {
      title: 'Test room', address: 'Street', photos, property_type: 'single_room', nearest_university: 'University of Lagos',
      price_per_year: 500000, distance_minutes: 5, rooms_available: 1, availability_date: new Date(),
      bathroom_type: 'private', furnishing: 'furnished', agency_fee: 4000, lister_type: 'direct_owner',
    }
    const create = (extra, code = 201) => request(actor, '/listings', 'POST', { ...room, ...extra }, code)
    await t.test('photo evidence is account-scoped, survives multiple batches and tracks edits', async () => {
      const { analyzeUploadedPhotos } = require('../src/services/ai-proof.service')
      const env = process.env
      const oldFetch = global.fetch
      process.env = { ...env, OPENAI_API_KEY: 'test-only', CLOUDINARY_CLOUD_NAME: 'fixture' }
      try {
        const urls = photos.map((_, i) => 'https://res.cloudinary.com/fixture/image/upload/v1/spacia/listings/img' + i + '.jpg')
        let calls = 0
        const reply = items => Response.json({ choices: [{ finish_reason: 'stop', message: {
          content: JSON.stringify({ photos: items }),
        } }] })
        global.fetch = async (url, options) => {
          calls++
          const parsed = JSON.parse(options.body)
          assert.equal(parsed.response_format.json_schema.strict, true)
          const images = parsed.messages[1].content.filter(item => item.type === 'image_url')
          return reply(images.map((img, i) => ({ photo: i + 1, detected:
            img.image_url.url === urls[0] ? ['bedroom', 'bedroom'] : img.image_url.url === urls[4] ? ['meter'] : [] })))
        }
        await analyzeUploadedPhotos(urls.slice(0, 3), actor.id)
        await analyzeUploadedPhotos(urls.slice(3), actor.id)
        assert.equal(calls, 2)
        const claims = { kitchen: true, entrance: true }
        const forged = { provider: 'openai', evidence: [{ photo: 1, detected: ['kitchen'] }] }
        const checked = await create({ photos: urls, room_proof: claims, ai_proof: forged })
        assert.deepEqual(checked.ai_proof.detected, ['bedroom', 'meter'])
        assert.equal(checked.ai_proof.evidence[4].photo, 5)
        assert.equal(checked.proof_verified, false)
        const other = await request(owner, '/listings', 'POST', { ...room, photos: urls, ai_proof: forged }, 201)
        assert.equal(other.ai_proof.provider, 'heuristic')
        const path = '/listings/' + checked._id
        const changed = await request(actor, path, 'PUT', {
          photos: [urls[4], ...urls.slice(1, 4), photos[0]], ai_proof: forged,
        })
        assert.deepEqual(changed.ai_proof.detected, ['meter'])
        assert.equal(changed.ai_proof.evidence[0].photo, 1)
        assert.equal(changed.ai_proof.evidence.length, 4)
        global.fetch = async () => reply([{ photo: 2, detected: ['bedroom'] }])
        assert.equal((await analyzeUploadedPhotos([urls[0]])).provider, 'heuristic')
        global.fetch = async () => reply([{ photo: 1, detected: ['pool'] }])
        assert.equal((await analyzeUploadedPhotos([urls[0]])).provider, 'heuristic')
        const preserved = await request(reviewer, '/admin' + path + '/analyze-proof', 'POST')
        assert.deepEqual(preserved.ai_proof.detected, ['meter'])
        assert.equal(preserved.scan_error.code, 'input')
        const demo = await create({ photos: photos.map((_, i) => 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14a' + i + '?w=1200') })
        const scanDemo = () => request(reviewer, '/admin/listings/' + demo._id + '/analyze-proof', 'POST')
        global.fetch = async () => reply(photos.map((_, i) => ({ photo: i + 1, detected: i ? [] : ['bedroom'] })))
        const scanned = await scanDemo()
        assert.equal(scanned.scan_error, undefined)
        assert.equal(scanned.ai_proof.provider, 'openai')
        assert.equal(scanned.ai_proof.evidence.length, 5)
        for (const [status, code, reason] of [
          [401, 'invalid_api_key', 'auth'], [429, 'insufficient_quota', 'billing'],
          [429, 'rate_limit_exceeded', 'rate_limit'], [400, 'invalid_image_url', 'image'],
        ]) {
          global.fetch = async () => Response.json({ error: { code, message: 'private provider detail' } }, { status })
          const failed = await scanDemo()
          assert.equal(failed.scan_error.code, reason)
          assert.equal(failed.scan_error.status, status)
          assert.equal(failed.updatedAt, scanned.updatedAt)
          assert.deepEqual(failed.ai_proof, scanned.ai_proof)
          assert.ok(!JSON.stringify(failed).includes('private provider detail'))
        }
        global.fetch = async () => reply([])
        assert.equal((await scanDemo()).scan_error.code, 'output')
        delete process.env.OPENAI_API_KEY
        assert.equal((await scanDemo()).scan_error.code, 'missing_key')
        const savedDemo = await Listing.findById(demo._id).lean()
        assert.equal(savedDemo.scan_error, undefined)
        assert.equal(savedDemo.ai_proof.provider, 'openai')
        assert.equal(preserved.suspicious, false)
      } finally {
        global.fetch = oldFetch
        process.env = env
      }
    })
    await create({ agency_fee: -1 }, 400)
    await create({ nearest_university: 'Missing institution' }, 400)
    const extraSchool = await create({ nearest_university: 'Example College of Education' })
    assert.equal(extraSchool.nearest_university, 'EXCOE')
    const draft = await create({ pilot_status: 'approved' })
    assert.equal(draft.pilot_status, undefined)
    assert.equal(draft.total_move_in_cost, 504000)
    const id = draft._id
    await alerts.collectRoomAlerts()
    assert.equal(await Alert.countDocuments(), 0)
    await request(reviewer, '/admin/listings/' + id, 'PATCH', { status: 'active' }, 409)
    process.env.CLIENT_URL = 'https://example.invalid'
    process.env.PAYSTACK_SECRET_KEY = 'sk_test_' + randomUUID()
    let checkouts = 0
    global.fetch = async (url, opt) => {
      if (url.includes('/verify/')) return success({ reference: url.split('/').pop(), status: 'pending' })
      const payload = JSON.parse(opt.body)
      assert.match(payload.reference, /^spacia-[a-z0-9-]+$/)
      assert.equal(payload.amount, 1000000)
      checkouts++
      return success({ reference: payload.reference, authorization_url: 'https://checkout.paystack.com/fixture' })
    }
    const checkout = (listing_id, expected) => request(actor, '/payments/initialize', 'POST', { listing_id }, expected)
    const starts = await Promise.all([1, 2].map(() => checkout(id, null)))
    const { reference } = await starts.find(r => r.ok).json()
    assert.equal((await checkout(id)).reference, reference)
    assert.equal(checkouts, 1)
    global.fetch = async () => success({ reference, status: 'success', currency: 'NGN', amount: 1000000, domain: 'test' })
    const event = { event: 'charge.success', data: { reference } }
    const raw = Buffer.from(JSON.stringify(event))
    const webhook = { body: event, rawBody: raw, headers: { 'x-paystack-signature':
      createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(raw).digest('hex') } }
    await Promise.all([1, 2].map(() => payments.paystackWebhook(webhook, response())))
    assert.equal((await Listing.findById(id)).status, 'active')
    for (const query of ['university=unilag', 'search=University%20of%20Lagos', 'search=Akoka']) {
      const found = await request(visitor, '/listings?' + query)
      assert.ok(found.listings.some(l => l._id === id && l.nearest_university === 'UNILAG'))
    }
    assert.equal((await request(visitor, '/schools')).find(s => s.code === 'UNILAG').count, 1)
    assert.equal(notices.filter(([, subject]) => subject === 'Listing fee receipt').length, 1)
    await Promise.all([alerts.collectRoomAlerts(), alerts.collectRoomAlerts()])
    await Promise.all([alerts.deliverRoomAlerts(), alerts.deliverRoomAlerts()])
    assert.equal(mails.length, 1)
    assert.equal(mails[0][0], student.email)
    assert.equal(mails[0][2][0].id, id)
    assert.equal(await Alert.countDocuments(), 3)
    const inbox = await request(visitor, '/alerts')
    assert.equal(inbox.unread, 1)
    assert.equal(inbox.items[0].room.id, id)
    const read = '/alerts/read/' + inbox.items[0].id
    await request(muted, read, 'PATCH')
    assert.equal((await request(visitor, '/alerts?count=true')).unread, 1)
    await request(visitor, read, 'PATCH')
    assert.equal((await request(visitor, '/alerts')).unread, 0)
    await request(muted, '/alerts/read/all', 'PATCH')
    assert.equal((await request(muted, '/alerts')).unread, 0)
    const token = mails[0][3]
    await request(visitor, '/alerts/unsubscribe', 'POST', { token })
    assert.equal((await request(visitor, '/alerts/preferences')).preferences[0].frequency, 'off')
    assert.equal((await request(weekly, '/alerts/preferences')).preferences[0].frequency, 'weekly')
    await request(visitor, prefs, 'PATCH', { ...instant, maxRent: 499999 })
    await request(actor, '/listings/' + id + '/confirm-availability', 'PATCH')
    await alerts.collectRoomAlerts()
    assert.equal(await Alert.countDocuments(), 3)
    assert.equal((await reservations.secureSpace({ user, body: { listing_id: id } }, response())).code, 403)
    const manual = await User.create({ ...account('agent'), email_verified: true })
    const apply = (who, code, consent = true) => request(who, '/verification/in-person', 'POST', { consent }, code)
    await apply(visitor, 403)
    await apply(manual, 400, false)
    await apply(manual, 200)
    await apply(manual, 409)
    const record = (await request(reviewer, '/admin/verifications')).find(a => a._id === manual.id)
    assert.equal(record.verification_method, 'in_person')
    const review = (body, code) => request(reviewer, '/admin/verifications/' + manual.id, 'PATCH', { status: 'verified', ...body }, code)
    await review({}, 409)
    const attended = { method: 'in_person', id_checked: true, submitted_at: record.verification_consent_at }
    await review(attended, 400)
    await review({ ...attended, authority_checked: true }, 200)
    const verified = await User.findById(manual.id)
    assert.equal(verified.verification_status, 'verified')
    assert.equal(verified.nin, undefined)
    assert.equal(verified.verification_authority_checked, true)
    assert.equal(String(verified.verification_reviewed_by), reviewer.id)
    const PilotWaiver = require('../src/models/PilotWaiver').default
    await PilotWaiver.init()
    const pilots = await Promise.all([1, 2].map(() => create({ pilot_request: true })))
    const first = pilots[0]
    assert.equal(first.pilot_status, 'requested')
    assert.equal(first.lister_type, 'agent')
    const bid = '/listings/' + first._id
    const aiKey = process.env.OPENAI_API_KEY
    const savedFetch = global.fetch
    try {
      process.env.OPENAI_API_KEY = 'test-only'
      global.fetch = async () => new Response('provider internal detail', { status: 429 })
      const reviewPath = '/admin' + bid + '/analyze-proof'
      const fallback = await request(reviewer, reviewPath, 'POST')
      assert.equal(fallback.ai_proof.status, 'review')
      assert.equal(fallback.suspicious, false)
      assert.deepEqual(fallback.ai_proof.detected, [])
      assert.ok(!JSON.stringify(fallback).includes('provider internal detail'))
      global.fetch = async () => Response.json({ choices: [{ message: { content: '{}' } }] })
      assert.equal((await request(reviewer, reviewPath, 'POST')).suspicious, false)
    } finally {
      global.fetch = savedFetch
      if (aiKey === undefined) delete process.env.OPENAI_API_KEY
      else process.env.OPENAI_API_KEY = aiKey
    }
    await request(visitor, bid, 'GET', undefined, 404)
    const approve = (p, who = reviewer, decision = 'approved', updatedAt = p.updatedAt) =>
      request(who, '/admin/listings/' + p._id + '/pilot', 'PATCH', { decision, updatedAt }, null)
    assert.equal((await approve(first, actor)).status, 403)
    assert.equal((await approve(first, reviewer, 'approved', new Date(0).toISOString())).status, 409)
    Object.assign(first, await request(actor, bid, 'PUT', { status: 'active', pilot_status: 'approved' }))
    assert.equal(first.status, 'pending')
    assert.equal(first.pilot_status, 'requested')
    await checkout(first._id, 409)
    await User.updateOne({ _id: actor.id }, { verification_status: 'suspended' })
    assert.equal((await approve(first)).status, 409)
    await create({ pilot_request: true }, 400)
    await User.updateOne({ _id: actor.id }, { verification_status: 'verified' })
    const results = await Promise.all(pilots.map(p => approve(p)))
    assert.deepEqual(results.map(r => r.status).sort(), [200, 409])
    const win = pilots[results.findIndex(r => r.ok)]
    const lose = pilots.find(p => p !== win)
    assert.equal((await approve(win)).status, 409)
    assert.equal((await approve(lose, reviewer, 'declined')).status, 200)
    assert.equal((await Listing.findById(lose._id)).pilot_status, 'declined')
    const waiver = await PilotWaiver.findOne()
    assert.equal(String(waiver.approved_by), reviewer.id)
    assert.equal(String(waiver.listing_id), win._id)
    await request(visitor, '/listings/' + win._id)
    await alerts.collectRoomAlerts()
    assert.equal(await Alert.countDocuments({ listing: win._id }), 2)
    await request(weekly, '/alerts/read/all', 'PATCH')
    const monday = alerts.nextDigest(new Date())
    assert.equal(monday.getUTCDay(), 1)
    assert.equal(monday.getUTCHours(), 7)
    await alerts.deliverRoomAlerts(new Date(monday.getTime() - 1000))
    assert.equal(mails.length, 1)
    mailer.mock.mockImplementationOnce(async () => { throw new Error('Test mail outage') })
    await alerts.deliverRoomAlerts(monday)
    await alerts.deliverRoomAlerts(new Date(monday.getTime() + 180000))
    assert.equal(mails.length, 2)
    assert.equal(mails[1][2].length, 2)
    assert.equal(mails[1][0], weekly.email)
    await request(visitor, prefs, 'PATCH', { ...instant, roomType: 'flat' })
    const sample = { ...room, nearest_university: 'UNILAG', landlord_id: actor.id, published_at: new Date(), alerts_processed: false }
    for (const extra of [{ is_demo: true }, { suspicious: true }, { status: 'pending' }, { pilot_status: 'requested' }]) {
      await Listing.create({ ...sample, ...extra })
    }
    await alerts.collectRoomAlerts()
    assert.equal(await Alert.countDocuments(), 5)
    const withdrawn = await Listing.create(sample)
    await alerts.collectRoomAlerts()
    assert.equal(await Alert.countDocuments({ listing: withdrawn._id }), 2)
    await Listing.updateOne({ _id: withdrawn._id }, { status: 'rented' })
    await alerts.deliverRoomAlerts(new Date(Date.now() + 8 * 86400000))
    assert.equal(mails.length, 2)
    assert.equal((await request(weekly, '/alerts')).items[0].room, null)
    assert.ok(await SchoolInterest.exists({ student: visitor.id }))
    assert.equal(await Payment.countDocuments({ listing_id: win._id }), 0)
    await create({ pilot_request: true }, 409)
    await apply(await User.create({ ...account('agent'), email_verified: true }), 409)
    assert.equal((await request(actor, '/verification/status')).pilot_available, false)
    const msg = { listing_id: win._id, content: 'Is this room available?' }
    const chats = await Promise.all([1, 2].map(() => request(visitor, '/messages', 'POST', msg, 201)))
    assert.equal(chats[0]._id, chats[1]._id)
    assert.equal((await Listing.findById(win._id)).inquiries, 1)
    const readPath = '/messages/' + chats[0]._id + '/read'
    const seen = { last_message_at: chats.map(c => c.last_message_at).sort().at(-1) }
    await request(agent, readPath, 'PATCH', seen, 404)
    await request(actor, readPath, 'PATCH', seen)
    await t.test('private chat photos, participant access, proof requests and reports', async t => {
      const store = require('../src/services/chat-photos')
      const Report = require('../src/models/Report').default
      const image = await require('sharp')({ create: { width: 48, height: 32, channels: 3, background: 'white' } }).png().toBuffer()
      const media = new Map()
      t.mock.method(store, 'storeChatPhoto', async (id, bytes) => { media.set(id, bytes) })
      t.mock.method(store, 'readChatPhoto', async id => media.get(id))
      t.mock.method(store, 'discardChatPhotos', async ids => ids.forEach(id => media.delete(id)))
      const oldFetch = global.fetch
      const env = process.env
      process.env = { ...env, OPENAI_API_KEY: 'test-only' }
      t.after(() => { global.fetch = oldFetch; process.env = env })
      let scans = 0
      global.fetch = async (url, options) => {
        scans++
        const body = JSON.parse(options.body)
        assert.equal(body.store, false)
        assert.match(body.messages[1].content[1].image_url.url, /^data:image\/jpeg;base64,/)
        assert.ok(!options.body.includes('private caption'))
        return Response.json({ choices: [{ finish_reason: 'stop', message: {
          content: JSON.stringify({ photos: [{ photo: 1, detected: ['meter'] }] }),
        } }] })
      }
      const form = (reply, count = 1, bytes = image) => {
        const body = new FormData()
        body.append('content', 'private caption')
        if (reply) body.append('proof_reply_to', reply)
        for (let i = 0; i < count; i++) body.append('photos', new Blob([bytes], { type: 'image/png' }), 'x.png')
        return body
      }
      const thread = '/messages/' + chats[0]._id
      const post = (who, body, status = 200) => request(who, thread + '/messages', 'POST', body, status)
      const originalProof = (await Listing.findById(win._id).lean()).ai_proof
      await post(agent, form(), 404)
      await post(visitor, form(null, 6), 400)
      await post(visitor, form(null, 1, Buffer.from('invalid')), 400)
      await post(actor, { proof_request: 'meter' }, 403)
      await post(visitor, { proof_request: 'anything' }, 400)
      const ordinary = (await post(visitor, form(null, 5))).messages.at(-1)
      assert.equal(ordinary.photos.length, 5)
      assert.equal(scans, 0)
      const path = thread + '/photos/' + ordinary.photos[0]
      for (const participant of [actor, visitor]) {
        const photo = await request(participant, path, 'GET', undefined, null)
        assert.equal(photo.status, 200)
        assert.equal(photo.headers.get('content-type'), 'image/jpeg')
        assert.match(photo.headers.get('cache-control'), /no-store/)
        assert.equal(Buffer.from(await photo.arrayBuffer()).toString('hex', 0, 2), 'ffd8')
      }
      await request(agent, path, 'GET', undefined, 404)
      await request(reviewer, path + '?preview=1', 'GET', undefined, 404)
      const report = { reason: 'misleading', details: 'not this room' }
      await request(agent, path + '/report', 'POST', report, 404)
      await request(visitor, path + '/report', 'POST', report, 404)
      await request(actor, path + '/report', 'POST', report, 201)
      await request(actor, path + '/report', 'POST', report, 201)
      const reports = await Report.find({ message_id: ordinary._id })
      assert.equal(reports.length, 1)
      assert.equal(String(reports[0].reported_user_id), visitor.id)
      const ask = async area => (await post(visitor, { proof_request: area })).messages.at(-1)._id
      const id = await ask('meter')
      await post(visitor, { proof_request: 'meter' }, 409)
      await post(visitor, form(id), 403)
      await post(actor, { content: 'fake', proof_reply_to: id }, 400)
      await post(actor, form(ordinary._id), 400)
      const answer = (await post(actor, form(id))).messages.at(-1)
      assert.equal(answer.proof_result, 'matched')
      assert.equal(answer.proof_photo, 1)
      await post(actor, form(id), 409)
      assert.equal(scans, 1)
      const noMatch = await post(actor, form(await ask('bedroom')))
      assert.equal(noMatch.messages.at(-1).proof_result, 'not_detected')
      global.fetch = async () => new Response(null, { status: 503 })
      const unavailable = await post(actor, form(await ask('water_source')))
      assert.equal(unavailable.messages.at(-1).proof_result, 'unavailable')
      assert.equal(unavailable.messages.at(-1).photos.length, 1)
      const forged = await post(actor, { content: 'text only', photos: ['foo'], proof_result: 'matched' })
      assert.equal(forged.messages.at(-1).photos, undefined)
      assert.equal(forged.messages.at(-1).proof_result, undefined)
      assert.deepEqual((await Listing.findById(win._id).lean()).ai_proof, originalProof)
    })
    const slot = { listing_id: win._id, requested_date: new Date(Date.now() + 7200000).toISOString() }
    await request(visitor, '/viewings', 'POST', msg, 400)
    const requests = await Promise.all([1, 2].map(() => request(visitor, '/viewings', 'POST', slot, null)))
    assert.deepEqual(requests.map(r => r.status).sort(), [201, 409])
    const visit = await requests.find(r => r.ok).json()
    const change = (who, status, code) => request(who, '/viewings/' + visit._id, 'PATCH', { status }, code)
    await change(visitor, 'confirmed', 403)
    await change(actor, 'confirmed')
    await change(visitor, 'cancelled')
    await change(actor, 'confirmed', 409)
    await request(visitor, '/viewings', 'POST', slot, 201)
    const readiness = await request(reviewer, '/admin/launch-readiness')
    assert.equal(readiness.metrics.successful_payments, 1)
    assert.equal(readiness.checks.find(c => c.key === 'payment_path').status, 'warn')
  })
})
