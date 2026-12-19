import { Request, Response } from 'express'
import { notifyAccount } from '../services/email.service'
import Listing from '../models/Listing'
import mongoose from 'mongoose'
import { firstPublication, publicationError } from '../services/publication'
import { retryAt, settle } from '../services/settlement'
import { randomUUID } from 'crypto'
import Payment from '../models/Payment'
import Reservation from '../models/Reservation'
import { AuthRequest } from '../middleware/auth'
import { clientUrl, checkTransaction, paymentMode, listingCheckoutReady, isValidWebhookSignature, paystackHeaders } from '../services/paystack'
import { finalizeReservationPayment } from './reservations.controller'

const LISTING_FEE_KOBO = 1000000 // ₦10,000 in kobo

export async function initializePayment(req: AuthRequest, res: Response) {
  try {
    const { listing_id } = req.body
    const listing = await Listing.findOne({ _id: listing_id, landlord_id: req.user!.id })
    if (!listing) return res.status(404).json({ message: 'Listing not found' })

    const issue = await publicationError(listing)
    if (issue) return res.status(400).json({ message: issue })
    if (listing.status !== 'pending' || await Payment.exists({ listing_id, status: 'success' })) {
      return res.status(409).json({ message: 'This listing does not need another payment.' })
    }
    if (listing.pilot_status === 'requested' || listing.pilot_status === 'approved') {
      return res.status(409).json({ message: 'This pilot listing does not require payment.' })
    }
    if (listing.is_demo || !listingCheckoutReady()) {
      return res.status(503).json({ message: 'Checkout is unavailable. Your listing is saved.' })
    }

    // Acquire one durable checkout per listing before contacting Paystack.
    // A second tab can resume that checkout, never create a competing charge.
    const previous = await Payment.findOne({ checkout_for: listing._id }).select('+checkout_url')
    if (previous) {
      if (previous.mode !== paymentMode() || String(previous.user_id) !== req.user!.id) {
        return res.status(409).json({ message: 'This payment needs review. Contact support.' })
      }
      const result = await completeListingPayment(previous.reference)
      if (result?.status === 'success') {
        return res.status(409).json({ message: 'Payment received. Check your listings.' })
      }
      if (!result && previous.checkout_url) {
        return res.json({ authorization_url: previous.checkout_url, reference: previous.reference })
      }
      if (!result) return res.status(409).json({ message: 'Checkout is starting. Try again shortly.' })
    }

    const reference = 'spacia-' + randomUUID()
    await Payment.create({
      listing_id, checkout_for: listing._id, user_id: req.user!.id, reference,
      amount: LISTING_FEE_KOBO / 100, mode: paymentMode(), reconcile_at: retryAt(),
    })
    try {
      // A previous checkout could have completed while this request acquired its lock.
      if (await Payment.exists({ listing_id, status: 'success' })) throw new Error('Already paid')
      const response = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST', headers: paystackHeaders(), signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          email: req.user!.email, amount: LISTING_FEE_KOBO, currency: 'NGN', reference,
          metadata: { purpose: 'listing_fee', listing_id, user_id: req.user!.id },
          callback_url: `${clientUrl()}/dashboard/listings/payment-callback`,
        }),
      })
      const data = await response.json() as any
      const url = data?.data?.authorization_url
      if (!response.ok || !data.status || data.data.reference !== reference ||
          typeof url !== 'string' || !url.startsWith('https://checkout.paystack.com/')) {
        throw new Error('Invalid checkout')
      }
      const saved = await Payment.updateOne({ reference, status: 'pending' }, { checkout_url: url })
      if (!saved.matchedCount) throw new Error('Checkout changed')
      return res.json({ authorization_url: url, reference })
    } catch {
      // No URL was returned to the browser. Keep the reference for late webhooks.
      await failCheckout(reference)
      return res.status(502).json({ message: 'Checkout unavailable. Retry from My listings.' })
    }
  } catch (err: any) {
    if (err?.code === 11000) return res.status(409).json({ message: 'Checkout already started. Try again shortly.' })
    return res.status(500).json({ message: 'Could not start checkout.' })
  }
}

async function failCheckout(reference: string) {
  return Payment.findOneAndUpdate({ reference, status: 'pending' }, {
    $set: { status: 'failed' }, $unset: { reconcile_at: 1, checkout_for: 1, checkout_url: 1 },
  }, { new: true })
}

export async function completeListingPayment(reference: string) {
  const pending = await Payment.findOne({ reference })
  if (!pending || pending.status === 'success') return pending
  if (pending.mode && pending.mode !== paymentMode()) return null
  const verification = await checkTransaction(reference, Math.round(pending.amount * 100))
  if (!verification) return null
  if (verification.failed) return failCheckout(reference)
  if (verification.tx.domain && verification.tx.domain !== paymentMode()) return null

  let changed = false
  const result = await mongoose.connection.transaction(async session => {
    changed = false
    const payment = await Payment.findOneAndUpdate(
      { reference, status: { $ne: 'success' } },
      { $set: { status: 'success', paid_at: new Date(), mode: verification.tx.domain },
        $unset: { reconcile_at: 1, checkout_for: 1, checkout_url: 1 } },
      { new: true, session })
    if (!payment) return Payment.findOne({ reference }).session(session)
    changed = true
    const listing = await Listing.findOne({
      _id: payment.listing_id, landlord_id: payment.user_id, status: 'pending',
    }).session(session)
    if (listing && !listing.is_demo && !await publicationError(listing, session)) {
      await Listing.updateOne({ _id: listing._id }, { status: 'active', ...firstPublication(listing) }, { session })
    }
    return payment
  })
  if (changed && result) {
    void notifyAccount(result.user_id, 'Listing fee receipt',
      `We received NGN ${result.amount.toLocaleString('en-NG')}. Reference: ${reference}.`, '/dashboard/listings')
  }
  return result
}

export async function verifyPayment(req: AuthRequest, res: Response) {
  const reference = String(req.params.reference)
  const owned = await Payment.exists({ reference, user_id: req.user!.id })
  if (!owned) return res.status(404).json({ message: 'Payment not found' })
  const payment = await completeListingPayment(reference)
  if (!payment) return res.status(202).json({ state: 'processing' })
  if (payment.status === 'failed') return res.json({ state: 'failed' })
  const listing = await Listing.findById(payment.listing_id)
  const live = listing?.status === 'active' && !await publicationError(listing)
  res.json({ state: live ? 'live' : 'paid', listing_id: payment.listing_id })
}

// Only acknowledge a charge after the transaction commits. Settlement intents
// already live in MongoDB and can also be reconciled by the worker.
export async function paystackWebhook(req: Request, res: Response) {
  if (!isValidWebhookSignature((req as any).rawBody, req.headers['x-paystack-signature'])) {
    return res.status(400).send('Invalid signature')
  }
  const { event, data } = req.body
  if (event === 'charge.success') {
    const reference = String(data?.reference || '')
    if (reference.startsWith('secure_')) {
      const reservation = await finalizeReservationPayment(reference)
      if (!reservation || ['pending', 'cancelled', 'processing'].includes(reservation.status)) {
        return res.sendStatus(503)
      }
    } else if (/^spacia[-_]/.test(reference) && (await completeListingPayment(reference))?.status !== 'success') {
      return res.sendStatus(503)
    }
  } else if (event?.startsWith('transfer.') && data?.reference) {
    const filter = { payout_reference: data.reference, status: 'released' }
    if (event === 'transfer.reversed') {
      await Reservation.updateOne(filter, { payout_status: 'failed', $unset: { reconcile_at: 1 } })
    } else {
      const r = await Reservation.findOne(filter).select('+payout_recipient')
      if (r) await settle(r)
    }
  } else if (event?.startsWith('refund.') && data?.transaction_reference) {
    const r = await Reservation.findOne({ reference: data.transaction_reference, status: { $in: ['refunding', 'refunded'] } })
    if (r) await settle(r)
  }
  res.sendStatus(200)
}

// Claim due records one at a time so multiple instances can run the sweep.
// Poll abandoned checkouts for a day. Late successful webhooks remain valid.
export async function reconcilePayments() {
  const recent = new Date(Date.now() - 86400000)
  for (let i = 0; i < 20; i++) {
    const due = { reconcile_at: { $lte: new Date() } }
    const claim = { reconcile_at: retryAt() }
    const options = { sort: { reconcile_at: 1 as const }, timestamps: false }
    const r = await Reservation.findOneAndUpdate({ ...due, $or: [
      { status: 'pending', createdAt: { $gt: recent } },
      { payout_status: 'processing' }, { refund_status: 'processing' },
    ] }, claim, options).select('+payout_recipient')
    const payment = await Payment.findOneAndUpdate({
      ...due, status: 'pending', createdAt: { $gt: recent },
    }, claim, options)
    if (!r && !payment) return
    // Isolate provider failures so one unavailable transaction cannot starve the others.
    const results = await Promise.allSettled([
      r?.status === 'pending' ? finalizeReservationPayment(r.reference) : r && settle(r),
      payment && completeListingPayment(payment.reference),
    ])
    for (const result of results) {
      if (result.status === 'rejected') console.warn('[reconcile] deferred', result.reason?.message)
    }
  }
}

export function startPaymentWorker() {
  if (!process.env.PAYSTACK_SECRET_KEY) return
  const run = async () => {
    try {
      await reconcilePayments()
    } catch (err) {
      console.error('[reconcile]', (err as Error).message)
    } finally {
      setTimeout(run, 30000).unref()
    }
  }
  void run()
}
