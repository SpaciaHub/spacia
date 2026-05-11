import { Response } from 'express'
import crypto from 'crypto'
import Listing from '../models/Listing'
import Payment from '../models/Payment'
import { AuthRequest } from '../middleware/auth'

const PAYSTACK_SECRET = () => process.env.PAYSTACK_SECRET_KEY!
const LISTING_FEE_KOBO = 1000000 // ₦10,000 in kobo

export async function initializePayment(req: AuthRequest, res: Response) {
  try {
    const { listing_id } = req.body
    const listing = await Listing.findOne({ _id: listing_id, landlord_id: req.user!.id })
    if (!listing) return res.status(404).json({ message: 'Listing not found' })

    const reference = `spacia_${listing_id}_${Date.now()}`

    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: req.user!.email,
        amount: LISTING_FEE_KOBO,
        reference,
        metadata: { listing_id, user_id: req.user!.id },
        callback_url: `${process.env.CLIENT_URL}/dashboard/listings/payment-callback`,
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

export async function verifyPayment(req: AuthRequest, res: Response) {
  try {
    const { reference } = req.params

    const response = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET()}` },
    })

    const data = await response.json() as any
    if (!data.status || data.data.status !== 'success') {
      return res.status(400).json({ message: 'Payment not successful' })
    }

    const payment = await Payment.findOneAndUpdate(
      { reference },
      { status: 'success' },
      { new: true }
    )

    if (payment) {
      await Listing.findByIdAndUpdate(payment.listing_id, { status: 'active' })
    }

    res.json({ message: 'Payment verified', listing_id: payment?.listing_id })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function paystackWebhook(req: any, res: Response) {
  const hash = crypto
    .createHmac('sha512', PAYSTACK_SECRET())
    .update(JSON.stringify(req.body))
    .digest('hex')

  if (hash !== req.headers['x-paystack-signature']) {
    return res.status(400).send('Invalid signature')
  }

  const event = req.body
  if (event.event === 'charge.success') {
    const reference = event.data.reference
    const payment = await Payment.findOneAndUpdate({ reference }, { status: 'success' }, { new: true })
    if (payment) await Listing.findByIdAndUpdate(payment.listing_id, { status: 'active' })
  }

  res.sendStatus(200)
}
