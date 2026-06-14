import { Response } from 'express'
import Listing from '../models/Listing'
import Reservation from '../models/Reservation'
import User from '../models/User'
import { sendLandlordPayout } from './payout.controller'
import { AuthRequest } from '../middleware/auth'

const PAYSTACK_SECRET = () => process.env.PAYSTACK_SECRET_KEY!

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
    if (listing.status !== 'active' || listing.rooms_available <= 0) {
      return res.status(400).json({ message: 'This space is no longer available' })
    }

    const deposit = depositFor(listing.price_per_year)
    const fee = platformFeeFor(listing.price_per_year)
    if (deposit <= 0) {
      return res.status(400).json({ message: 'This listing cannot be secured online yet' })
    }

    const reference = `secure_${listing_id}_${Date.now()}`
    const callbackUrl = `${process.env.CLIENT_URL}/listings/${listing_id}?secure_ref=${reference}`

    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET()}`,
        'Content-Type': 'application/json',
      },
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
      status: 'pending',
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

// GET /reservations/verify/:reference
// Called when the student returns from Paystack. We confirm the deposit was paid,
// then atomically take one room off the listing. If the room was already taken by
// someone who paid first, we refund this student instead of double-booking.
export async function verifyReservation(req: AuthRequest, res: Response) {
  try {
    const reference = String(req.params.reference)
    const reservation = await Reservation.findOne({ reference })
    if (!reservation) return res.status(404).json({ message: 'Reservation not found' })

    // Idempotent: if we already resolved this, just report the outcome.
    if (reservation.status === 'held' || reservation.status === 'released') {
      return res.json({ secured: true, reservation })
    }
    if (reservation.status === 'refunded' || reservation.status === 'cancelled') {
      return res.json({ secured: false, message: 'This space was already taken — your deposit was refunded.' })
    }

    const response = await fetch(`https://api.paystack.co/transaction/verify/${reference}`, {
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET()}` },
    })
    const data = await response.json() as any
    if (!data.status || data.data.status !== 'success') {
      return res.status(400).json({ message: 'Payment not successful' })
    }

    // Atomically claim a room: only succeeds if one is still available.
    const claimed = await Listing.findOneAndUpdate(
      { _id: reservation.listing_id, status: 'active', rooms_available: { $gt: 0 } },
      { $inc: { rooms_available: -1 } },
      { new: true }
    )

    if (!claimed) {
      // Someone paid first and took the last room — refund this student.
      const refund = await refundDeposit(reference)
      reservation.status = 'refunded'
      reservation.refund_status = refund.ok ? 'done' : 'failed'
      reservation.refund_reference = refund.reference
      await reservation.save()
      return res.json({ secured: false, message: 'This space was just taken — your deposit is being refunded.' })
    }

    reservation.status = 'held'
    await reservation.save()

    // Last room gone — take the listing off the market.
    if (claimed.rooms_available <= 0) {
      await Listing.findByIdAndUpdate(claimed._id, { status: 'rented' })
    }

    res.json({ secured: true, reservation })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

// POST /reservations/:id/confirm  — student confirms they moved in.
// Releases the held deposit to the landlord (minus Spacia's fee).
export async function confirmMoveIn(req: AuthRequest, res: Response) {
  try {
    const reservation = await Reservation.findById(String(req.params.id))
    if (!reservation) return res.status(404).json({ message: 'Reservation not found' })
    if (String(reservation.student_id) !== req.user!.id) {
      return res.status(403).json({ message: 'Not your reservation' })
    }
    if (reservation.status !== 'held') {
      return res.status(400).json({ message: 'This reservation cannot be confirmed' })
    }

    reservation.status = 'released'
    reservation.landlord_amount = Math.max(0, reservation.deposit_amount - reservation.platform_fee)

    // Pay the landlord their share via a Paystack Transfer — if they've set up payout.
    const landlord = await User.findById(reservation.landlord_id).select('payout_recipient_code')
    if (landlord?.payout_recipient_code) {
      const payout = await sendLandlordPayout(
        landlord.payout_recipient_code,
        reservation.landlord_amount,
        `Spacia deposit release for reservation ${reservation.reference}`
      )
      reservation.payout_status = payout.ok ? 'paid' : 'failed'
      reservation.payout_reference = payout.reference
    } else {
      // Landlord hasn't added payout details yet — funds stay in the platform balance
      // and are settled once they set up payout. Flagged so it isn't lost.
      reservation.payout_status = 'pending'
    }

    await reservation.save()

    res.json({ released: true, reservation, payout_status: reservation.payout_status })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

// POST /reservations/:id/refund — student (or admin) cancels: fake listing / no-show.
// Refunds the deposit and puts the room back on the market.
export async function refundReservation(req: AuthRequest, res: Response) {
  try {
    const reservation = await Reservation.findById(String(req.params.id))
    if (!reservation) return res.status(404).json({ message: 'Reservation not found' })
    const isStudent = String(reservation.student_id) === req.user!.id
    const isLandlord = String(reservation.landlord_id) === req.user!.id
    if (!isStudent && !isLandlord && req.user!.role !== 'admin') {
      return res.status(403).json({ message: 'Not allowed' })
    }
    if (reservation.status !== 'held') {
      return res.status(400).json({ message: 'This reservation cannot be refunded' })
    }

    const refund = await refundDeposit(reservation.reference)

    // Free the room regardless — the student is no longer taking it.
    await Listing.findByIdAndUpdate(reservation.listing_id, {
      $inc: { rooms_available: 1 },
      status: 'active',
    })

    reservation.status = 'refunded'
    reservation.refund_status = refund.ok ? 'done' : 'failed'
    reservation.refund_reference = refund.reference
    await reservation.save()

    res.json({ refunded: true, refund_status: reservation.refund_status, reservation })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

// GET /reservations/mine — a student's own reservations.
// Only returns reservations where the deposit was actually paid (held) or resolved
// (released/refunded). Unpaid `pending` holds — e.g. a Secure click where the student
// never completed payment — are hidden, and stale ones are cleaned up.
export async function myReservations(req: AuthRequest, res: Response) {
  try {
    await Reservation.deleteMany({
      student_id: req.user!.id,
      status: 'pending',
      expires_at: { $lt: new Date() },
    })

    const reservations = await Reservation.find({
      student_id: req.user!.id,
      status: { $ne: 'pending' },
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
      status: { $ne: 'pending' },
    })
      .populate('listing_id', 'title address')
      .populate('student_id', 'full_name phone email')
      .sort({ createdAt: -1 })
    res.json(reservations)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

// POST /reservations/:id/retry-refund — re-attempt a failed deposit refund.
export async function retryRefund(req: AuthRequest, res: Response) {
  try {
    const reservation = await Reservation.findById(String(req.params.id))
    if (!reservation) return res.status(404).json({ message: 'Reservation not found' })
    const isStudent = String(reservation.student_id) === req.user!.id
    const isLandlord = String(reservation.landlord_id) === req.user!.id
    if (!isStudent && !isLandlord && req.user!.role !== 'admin') {
      return res.status(403).json({ message: 'Not allowed' })
    }
    if (reservation.refund_status !== 'failed') {
      return res.status(400).json({ message: 'No failed refund to retry' })
    }
    const refund = await refundDeposit(reservation.reference)
    reservation.refund_status = refund.ok ? 'done' : 'failed'
    if (refund.reference) reservation.refund_reference = refund.reference
    await reservation.save()
    res.json({ refund_status: reservation.refund_status, reservation })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

// POST /reservations/:id/retry-payout — re-attempt a failed/pending landlord payout.
export async function retryPayout(req: AuthRequest, res: Response) {
  try {
    const reservation = await Reservation.findById(String(req.params.id))
    if (!reservation) return res.status(404).json({ message: 'Reservation not found' })
    const isLandlord = String(reservation.landlord_id) === req.user!.id
    if (!isLandlord && req.user!.role !== 'admin') {
      return res.status(403).json({ message: 'Not allowed' })
    }
    if (reservation.status !== 'released' || reservation.payout_status === 'paid') {
      return res.status(400).json({ message: 'Nothing to pay out for this reservation' })
    }
    const landlord = await User.findById(reservation.landlord_id).select('payout_recipient_code')
    if (!landlord?.payout_recipient_code) {
      return res.status(400).json({ message: 'Set up your payout account first' })
    }
    const payout = await sendLandlordPayout(
      landlord.payout_recipient_code,
      reservation.landlord_amount,
      `Spacia deposit release for reservation ${reservation.reference}`
    )
    reservation.payout_status = payout.ok ? 'paid' : 'failed'
    if (payout.reference) reservation.payout_reference = payout.reference
    await reservation.save()
    res.json({ payout_status: reservation.payout_status, reservation })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

// Calls Paystack to refund a deposit. Returns { ok, reference } — never throws.
async function refundDeposit(reference: string): Promise<{ ok: boolean; reference?: string }> {
  try {
    const response = await fetch('https://api.paystack.co/refund', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ transaction: reference }),
    })
    const data = await response.json() as any
    if (!data.status) return { ok: false }
    return { ok: true, reference: data.data?.reference ?? data.data?.transaction?.reference }
  } catch {
    return { ok: false }
  }
}
