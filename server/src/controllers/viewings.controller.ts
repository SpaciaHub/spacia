import { Response } from 'express'
import Viewing from '../models/Viewing'
import Listing from '../models/Listing'
import { publicListings } from '../services/publication'
import Review from '../models/Review'
import { AuthRequest } from '../middleware/auth'

export async function requestViewing(req: AuthRequest, res: Response) {
  try {
    const { listing_id, requested_date, message } = req.body

    const listing = await Listing.findOne({ _id: listing_id, ...await publicListings() })
    if (!listing) return res.status(404).json({ message: 'Listing not found' })

    const existing = await Viewing.findOne({
      listing_id,
      student_id: req.user!.id,
      status: 'pending',
    })
    if (existing) return res.status(400).json({ message: 'You already have a pending viewing request for this listing' })

    const viewing = await Viewing.create({
      listing_id,
      student_id: req.user!.id,
      landlord_id: listing.landlord_id,
      requested_date: new Date(requested_date),
      message,
    })

    await viewing.populate([
      { path: 'listing_id', select: 'title address' },
      { path: 'student_id', select: 'full_name phone' },
    ])

    res.status(201).json(viewing)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getMyViewings(req: AuthRequest, res: Response) {
  try {
    const { role, id } = req.user!
    const filter = role === 'student' ? { student_id: id } : { landlord_id: id }

    const viewings = await Viewing.find(filter)
      .populate('listing_id', 'title address photos')
      .populate('student_id', 'full_name phone email')
      .sort({ requested_date: 1 })

    if (role !== 'student') return res.json(viewings)

    const reviews = await Review.find({ student_id: id }).select('listing_id')
    const reviewedListingIds = new Set(reviews.map((review) => review.listing_id.toString()))
    res.json(viewings.map((viewing) => {
      const plain = viewing.toObject()
      const listingId = plain.listing_id?._id?.toString?.() ?? plain.listing_id?.toString?.()
      return {
        ...plain,
        can_review: plain.status === 'confirmed' &&
          new Date(plain.requested_date).getTime() <= Date.now() &&
          listingId &&
          !reviewedListingIds.has(listingId),
      }
    }))
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function updateViewingStatus(req: AuthRequest, res: Response) {
  try {
    const { status, requested_date } = req.body
    const { id: userId, role } = req.user!

    // Students can only cancel their own request; only the lister can confirm or decline.
    // (A student confirming their own viewing would unlock reviews without a real visit.)
    const allowed = role === 'student' ? ['cancelled'] : ['confirmed', 'declined', 'cancelled']
    if (status !== undefined && !allowed.includes(status)) {
      return res.status(403).json({ message: 'You cannot set that status' })
    }
    if (role === 'student' && requested_date) {
      return res.status(403).json({ message: 'Ask the lister to reschedule' })
    }

    const filter = role === 'student'
      ? { _id: req.params.id, student_id: userId }
      : { _id: req.params.id, landlord_id: userId }

    const update: any = {}
    if (status !== undefined) update.status = status
    if (requested_date) {
      update.requested_date = new Date(requested_date)
      update.reminder_24h_sent = false
      update.reminder_2h_sent = false
    }
    if (status !== undefined && status !== 'confirmed') {
      update.reminder_24h_sent = false
      update.reminder_2h_sent = false
    }

    const viewing = await Viewing.findOneAndUpdate(filter, update, { new: true })
      .populate('listing_id', 'title address')
      .populate('student_id', 'full_name phone')

    if (!viewing) return res.status(404).json({ message: 'Viewing not found' })
    res.json(viewing)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
