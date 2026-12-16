import { Request, Response } from 'express'
import Listing from '../models/Listing'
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

    const reference = `spacia_${listing_id}_${Date.now()}`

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
      status: 'pending',
    })

    res.json({ authorization_url: data.data.authorization_url, reference })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

// Marks a listing-fee payment successful (once) and puts the listing live unless an admin flagged it.
async function completeListingPayment(reference: string) {
  const pending = await Payment.findOne({ reference })
  if (!pending) return null
  if (pending.status === 'success') return pending

  const tx = await fetchSuccessfulTransaction(reference, Math.round(pending.amount * 100))
  if (!tx) return null

  const payment = await Payment.findOneAndUpdate(
    { reference, status: { $ne: 'success' } },
    { status: 'success' },
    { new: true }
  )
  if (payment) {
    await Listing.updateOne({ _id: payment.listing_id, status: { $ne: 'flagged' } }, { status: 'active' })
  }
  return payment ?? pending
}

export async function verifyPayment(req: AuthRequest, res: Response) {
  try {
    const reference = String(req.params.reference)
    const owned = await Payment.findOne({ reference, user_id: req.user!.id })
    if (!owned) return res.status(404).json({ message: 'Payment not found' })

    const payment = await completeListingPayment(reference)
    if (!payment || payment.status !== 'success') {
      return res.status(400).json({ message: 'Payment not successful' })
    }

    res.json({ message: 'Payment verified', listing_id: payment.listing_id })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

// Paystack webhook. Every event is re-checked with Paystack before money state changes.
export async function paystackWebhook(req: Request, res: Response) {
  if (!isValidWebhookSignature((req as any).rawBody, req.headers['x-paystack-signature'])) {
    return res.status(400).send('Invalid signature')
  }

  // Answer quickly; Paystack retries on slow or failed responses.
  res.sendStatus(200)

  const event = req.body
  try {
    const data = event?.data ?? {}

    if (event?.event === 'charge.success') {
      const reference = String(data.reference || '')
      const purpose = data.metadata?.purpose
      if (purpose === 'secure_space' || reference.startsWith('secure_')) {
        await finalizeReservationPayment(reference)
      } else {
        await completeListingPayment(reference)
      }
      return
    }

    if (event?.event === 'transfer.success' || event?.event === 'transfer.failed' || event?.event === 'transfer.reversed') {
      const payoutStatus = event.event === 'transfer.success' ? 'paid' : 'failed'
      await Reservation.updateOne({ payout_reference: data.reference }, { payout_status: payoutStatus })
      return
    }

    if (event?.event === 'refund.processed' || event?.event === 'refund.failed') {
      const transactionRef = data.transaction_reference || data.transaction?.reference
      if (transactionRef) {
        await Reservation.updateOne(
          { reference: transactionRef },
          { refund_status: event.event === 'refund.processed' ? 'done' : 'failed' }
        )
      }
    }
  } catch (err) {
    console.error('[webhook] failed to process event', event?.event, err)
  }
}
