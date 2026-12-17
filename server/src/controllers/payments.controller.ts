import { Request, Response } from 'express'
import Listing from '../models/Listing'
import mongoose from 'mongoose'
import { publicationError } from '../services/publication'
import { retryAt, settle } from '../services/settlement'
import { randomUUID } from 'crypto'
import Payment from '../models/Payment'
import Reservation from '../models/Reservation'
import { AuthRequest } from '../middleware/auth'
import { clientUrl, fetchSuccessfulTransaction, isValidWebhookSignature, paystackHeaders } from '../services/paystack'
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
    const reference = 'spacia_' + randomUUID()

    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: paystackHeaders(),
      body: JSON.stringify({
        email: req.user!.email,
        amount: LISTING_FEE_KOBO,
        reference,
        metadata: { purpose: 'listing_fee', listing_id, user_id: req.user!.id },
        callback_url: `${clientUrl()}/dashboard/listings/payment-callback`,
      }),
    })

    const data = await response.json() as any
    if (!data.status) return res.status(400).json({ message: data.message })

    await Payment.create({
      listing_id,
      user_id: req.user!.id,
      reference,
      amount: LISTING_FEE_KOBO / 100,
      status: 'pending', reconcile_at: retryAt(),
    })

    res.json({ authorization_url: data.data.authorization_url, reference })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function completeListingPayment(reference: string) {
  const pending = await Payment.findOne({ reference })
  if (!pending || pending.status === 'success') return pending
  if (!await fetchSuccessfulTransaction(reference, Math.round(pending.amount * 100))) return null

  return mongoose.connection.transaction(async session => {
    const payment = await Payment.findOneAndUpdate(
      { reference, status: { $ne: 'success' } },
      { $set: { status: 'success' }, $unset: { reconcile_at: 1 } },
      { new: true, session })
    if (!payment) return Payment.findOne({ reference }).session(session)
    const listing = await Listing.findOne({
      _id: payment.listing_id, landlord_id: payment.user_id, status: 'pending',
    }).session(session)
    if (listing && !await publicationError(listing, session)) {
      await Listing.updateOne({ _id: listing._id }, { status: 'active' }, { session })
    }
    return payment
  })
}

export async function verifyPayment(req: AuthRequest, res: Response) {
  const reference = String(req.params.reference)
  const owned = await Payment.exists({ reference, user_id: req.user!.id })
  if (!owned) return res.status(404).json({ message: 'Payment not found' })
  const payment = await completeListingPayment(reference)
  if (!payment) return res.status(202).json({ state: 'processing' })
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
    } else if (reference.startsWith('spacia_') && !await completeListingPayment(reference)) {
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
