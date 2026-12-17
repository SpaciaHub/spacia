import { Response } from 'express'
import Listing from '../models/Listing'
import Reservation from '../models/Reservation'
import User from '../models/User'
import mongoose from 'mongoose'
import { randomUUID } from 'crypto'
import { publicationError } from '../services/publication'
import { startPayout, startRefund, settle, settlementResult, retryAt } from '../services/settlement'
import { AuthRequest } from '../middleware/auth'

import { clientUrl, fetchSuccessfulTransaction, paystackHeaders } from '../services/paystack'

// Money rules for "Secure this space" — percentages of the listing's annual rent,
// so the deposit scales per listing. Tune these two numbers (fee must be < deposit).
const SECURE_DEPOSIT_PCT = 2 // % of annual rent the student pays to secure (credited toward rent)
const PLATFORM_FEE_PCT = 1   // % of annual rent Spacia keeps, taken from the deposit on release
const HOLD_MINUTES = 15       // how long the unpaid hold is shown as live

function roundToNaira(amount: number) {
  return Math.max(0, Math.round(amount / 100) * 100) // nearest ₦100
}
function depositFor(rent: number) {
  return roundToNaira((rent || 0) * SECURE_DEPOSIT_PCT / 100)
}
function platformFeeFor(rent: number) {
  return roundToNaira((rent || 0) * PLATFORM_FEE_PCT / 100)
}

// POST /reservations/secure  { listing_id }
// Student starts securing a space: we create a pending reservation and a Paystack
// checkout for the deposit. The room is NOT reserved yet — that happens only once
// the deposit is actually paid (see verifyReservation), which is what makes two
// students racing for the last room safe.
export async function secureSpace(req: AuthRequest, res: Response) {
  try {
    if (req.user!.role !== 'student') {
      return res.status(403).json({ message: 'Only students can secure a space' })
    }

    const { listing_id } = req.body
    const listing = await Listing.findById(listing_id)
    if (!listing) return res.status(404).json({ message: 'Listing not found' })
    if (String(listing.landlord_id) === req.user!.id) {
      return res.status(400).json({ message: 'You cannot secure your own listing' })
    }
    if (listing.status !== 'active' || listing.is_demo || await publicationError(listing)) {
      return res.status(400).json({ message: 'This space is no longer available' })
    }

    const deposit = depositFor(listing.price_per_year)
    const fee = platformFeeFor(listing.price_per_year)
    if (deposit <= 0) {
      return res.status(400).json({ message: 'This listing cannot be secured online yet' })
    }

    const reference = 'secure_' + randomUUID()
    const callbackUrl = `${clientUrl()}/listings/${listing_id}?secure_ref=${reference}`

    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: paystackHeaders(),
      body: JSON.stringify({
        email: req.user!.email,
        amount: deposit * 100, // Paystack works in kobo
        reference,
        metadata: { purpose: 'secure_space', listing_id, student_id: req.user!.id },
        callback_url: callbackUrl,
      }),
    })

    const data = await response.json() as any
    if (!data.status) return res.status(400).json({ message: data.message || 'Could not start payment' })

    await Reservation.create({
      listing_id,
      student_id: req.user!.id,
      landlord_id: listing.landlord_id,
      reference,
      deposit_amount: deposit,
      platform_fee: fee,
      landlord_amount: Math.max(0, deposit - fee),
      status: 'pending', reconcile_at: retryAt(),
      expires_at: new Date(Date.now() + HOLD_MINUTES * 60 * 1000),
    })

    res.json({
      authorization_url: data.data.authorization_url,
      reference,
      deposit_amount: deposit,
    })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

// Applies a paid deposit exactly once, whether it arrives from the student's redirect or the
// Paystack webhook. Confirms the amount with Paystack, then atomically takes one room off the
// listing. If the last room was already taken by someone who paid first, refunds this student.
export async function finalizeReservationPayment(reference: string) {
  const reservation = await Reservation.findOne({ reference })
  if (!reservation) return null
  if (!['pending', 'cancelled'].includes(reservation.status)) return reservation

  const tx = await fetchSuccessfulTransaction(reference, Math.round(reservation.deposit_amount * 100))
  if (!tx) return reservation

  // The room count and reservation either commit together or both roll back.
  // Never call the payment provider inside a retryable MongoDB transaction.
  const result = await mongoose.connection.transaction(async session => {
    const current = await Reservation.findById(reservation._id).session(session)
    if (!current || !['pending', 'cancelled'].includes(current.status)) return current
    const listing = await Listing.findOne({
      _id: current.listing_id, landlord_id: current.landlord_id, status: 'active',
      is_demo: { $ne: true }, rooms_available: { $gt: 0 },
    }).session(session)
    if (listing && depositFor(listing.price_per_year) === current.deposit_amount &&
        !await publicationError(listing, session)) {
      listing.rooms_available -= 1
      if (!listing.rooms_available) listing.status = 'rented'
      await listing.save({ session })
      current.status = 'held'
      current.reconcile_at = undefined
    } else {
      current.set(startRefund())
    }
    await current.save({ session })
    return current
  })
  if (result?.refund_status === 'processing') {
    await settle(result, true)
    return Reservation.findById(result._id)
  }
  return result
}

export async function verifyReservation(req: AuthRequest, res: Response) {
  const reference = String(req.params.reference)
  const owned = await Reservation.exists({ reference, student_id: req.user!.id })
  if (!owned) return res.status(404).json({ message: 'Reservation not found' })
  const reservation = await finalizeReservationPayment(reference)
  if (!reservation) return res.status(404).json({ message: 'Reservation not found' })
  const secured = ['held', 'released'].includes(reservation.status)
  const state = secured ? 'secured' : !['refunded', 'refunding'].includes(reservation.status) ? 'processing'
    : reservation.refund_status === 'done' ? 'refunded'
    : reservation.refund_status === 'failed' ? 'refund_failed' : 'refunding'
  res.status(state === 'processing' ? 202 : 200).json({ secured, state, listing_id: reservation.listing_id })
}

export async function confirmMoveIn(req: AuthRequest, res: Response) {
  const filter = { _id: req.params.id, student_id: req.user!.id, status: 'held' }
  const held = await Reservation.findOne(filter)
  if (!held) return res.status(409).json({ message: 'Reservation is no longer held' })
  const landlord = await User.findById(held.landlord_id).select('payout_recipient_code')
  const payout = landlord?.payout_recipient_code
    ? startPayout(landlord.payout_recipient_code) : { payout_status: 'pending' }
  const reservation = await Reservation.findOneAndUpdate(filter,
    { status: 'released', ...payout }, { new: true }).select('+payout_recipient')
  if (!reservation) return res.status(409).json({ message: 'Reservation already updated' })
  await settle(reservation, true)
  res.json(await settlementResult(reservation._id))
}

function participants(req: AuthRequest) {
  return req.user!.role === 'admin' ? {} :
    { $or: [{ student_id: req.user!.id }, { landlord_id: req.user!.id }] }
}

export async function refundReservation(req: AuthRequest, res: Response) {
  const reservation = await mongoose.connection.transaction(async session => {
    const current = await Reservation.findOneAndUpdate(
      { _id: req.params.id, status: 'held', ...participants(req) },
      startRefund(), { new: true, session })
    if (!current) return null
    const listing = await Listing.findByIdAndUpdate(current.listing_id,
      { $inc: { rooms_available: 1 } }, { new: true, session })
    if (listing?.status === 'rented' && !await publicationError(listing, session)) {
      await Listing.updateOne({ _id: listing._id }, { status: 'active' }, { session })
    }
    return current
  })
  if (!reservation) return res.status(409).json({ message: 'Reservation is no longer held' })
  await settle(reservation, true)
  res.json(await settlementResult(reservation._id))
}

// GET /reservations/mine — a student's own reservations.
// Only returns reservations where the deposit was actually paid (held) or resolved
// (released/refunded). Unpaid `pending` holds — e.g. a Secure click where the student
// never completed payment — are hidden, and stale ones are cleaned up.
export async function myReservations(req: AuthRequest, res: Response) {
  try {
    // Unpaid holds are hidden, never deleted: a student can still finish paying after the
    // 15-minute hold, and the webhook needs the record to credit that payment.
    const reservations = await Reservation.find({
      student_id: req.user!.id,
      status: { $nin: ['pending', 'cancelled'] },
    })
      .populate('listing_id', 'title address photos price_per_year')
      .sort({ createdAt: -1 })
    res.json(reservations)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

// GET /reservations/received — secures on the lister's own listings, with student contact.
export async function receivedReservations(req: AuthRequest, res: Response) {
  try {
    if (req.user!.role === 'student') {
      return res.status(403).json({ message: 'Listers only' })
    }
    const reservations = await Reservation.find({
      landlord_id: req.user!.id,
      status: { $nin: ['pending', 'cancelled'] },
    })
      .populate('listing_id', 'title address')
      .populate('student_id', 'full_name phone email')
      .sort({ createdAt: -1 })
    res.json(reservations)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function retryRefund(req: AuthRequest, res: Response) {
  const reservation = await Reservation.findOneAndUpdate(
    { _id: req.params.id, ...participants(req), status: 'refunding', refund_status: 'failed', settlement_version: 1 },
    startRefund(), { new: true })
  if (!reservation) return res.status(409).json({ message: 'Refund needs review before retrying' })
  await settle(reservation, true)
  res.json(await settlementResult(reservation._id))
}

export async function retryPayout(req: AuthRequest, res: Response) {
  const filter = {
    _id: req.params.id, status: 'released',
    ...(req.user!.role === 'admin' ? {} : { landlord_id: req.user!.id }),
    $or: [{ payout_status: 'pending', payout_reference: { $exists: false } },
      { payout_status: 'failed', settlement_version: 1 }],
  }
  const previous = await Reservation.findOne(filter)
  if (!previous) return res.status(409).json({ message: 'Payout needs review before retrying' })
  const landlord = await User.findById(previous.landlord_id).select('payout_recipient_code')
  if (!landlord?.payout_recipient_code) return res.status(400).json({ message: 'Set up your payout account first' })
  const reservation = await Reservation.findOneAndUpdate(
    { ...filter, payout_reference: previous.payout_reference ?? null },
    startPayout(landlord.payout_recipient_code), { new: true }).select('+payout_recipient')
  if (!reservation) return res.status(409).json({ message: 'Payout already updated' })
  await settle(reservation, true)
  res.json(await settlementResult(reservation._id))
}
