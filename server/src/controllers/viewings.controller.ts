import { Response } from 'express'
import { notifyAccount } from '../services/email.service'
import Viewing from '../models/Viewing'
import Listing from '../models/Listing'
import { publicListings } from '../services/publication'
import Review from '../models/Review'
import { AuthRequest } from '../middleware/auth'

function viewingTime(date: Date) {
  return date.toLocaleString('en-NG', { timeZone: 'Africa/Lagos', dateStyle: 'medium', timeStyle: 'short' }) + ' WAT'
}

export async function requestViewing(req: AuthRequest, res: Response) {
  const { listing_id, requested_date, message } = req.body
  const student_id = req.user!.id
  if (req.user!.role !== 'student') return res.status(403).json({ message: 'Students only.' })
  if (typeof requested_date !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d.*(?:Z|[+-]\d\d:\d\d)$/.test(requested_date) ||
      !(Date.parse(requested_date) > Date.now())) {
    return res.status(400).json({ message: 'Choose a future date and time in Lagos.' })
  }
  if (message != null && (typeof message !== 'string' || message.length > 1000)) {
    return res.status(400).json({ message: 'Keep the note under 1,000 characters.' })
  }
  const listing = await Listing.findOne({ _id: listing_id, is_demo: { $ne: true }, ...await publicListings() })
  if (!listing || String(listing.landlord_id) === student_id) return res.status(404).json({ message: 'Listing unavailable.' })

  const pair = { listing_id: listing._id, student_id }
  const now = new Date()
  await Viewing.updateMany({ ...pair, requested_date: { $lte: now }, status: 'pending' },
    { $set: { status: 'cancelled' }, $unset: { active_pair: 1 } })
  await Viewing.updateMany({ ...pair, requested_date: { $lte: now }, status: 'confirmed', active_pair: { $exists: true } },
    { $unset: { active_pair: 1 } })
  const duplicate = () => res.status(409).json({ message: 'You already have an upcoming request for this room.' })
  if (await Viewing.exists({ ...pair, status: { $in: ['pending', 'confirmed'] }, requested_date: { $gt: now } })) return duplicate()
  try {
    const viewing = await Viewing.create({
      ...pair, active_pair: listing.id + ':' + student_id, landlord_id: listing.landlord_id,
      requested_date: new Date(requested_date), message,
    })
    void notifyAccount(listing.landlord_id, 'New viewing request',
      `${listing.title}: ${viewingTime(viewing.requested_date)}. Confirm or decline in Viewings.`, '/dashboard/viewings')
    await viewing.populate([
      { path: 'listing_id', select: 'title address photos' },
      { path: 'student_id', select: 'full_name' },
    ])
    return res.status(201).json(viewing)
  } catch (err: any) {
    if (err.code === 11000) return duplicate()
    throw err
  }
}

export async function getMyViewings(req: AuthRequest, res: Response) {
  try {
    const { role, id } = req.user!
    const filter = role === 'student' ? { student_id: id } : { landlord_id: id }

    const viewings = await Viewing.find(filter)
      .populate('listing_id', 'title address photos')
      .populate('student_id', 'full_name')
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
  const { status, requested_date } = req.body
  const student = req.user!.role === 'student'
  if (requested_date !== undefined || !(student ? ['cancelled'] : ['confirmed', 'declined', 'cancelled']).includes(status)) {
    return res.status(403).json({ message: 'Invalid decision. Cancel and rebook to change the time.' })
  }
  const viewing = await Viewing.findOneAndUpdate({
    _id: req.params.id,
    ...(student ? { student_id: req.user!.id } : { landlord_id: req.user!.id }),
    status: status === 'cancelled' ? { $in: ['pending', 'confirmed'] } : 'pending',
    ...(status === 'confirmed' ? { requested_date: { $gt: new Date() } } : {}),
  }, { $set: { status }, ...(status === 'confirmed' ? {} : { $unset: { active_pair: 1 } }) }, { new: true })
    .populate('listing_id', 'title address photos')
    .populate('student_id', 'full_name')
  if (!viewing) return res.status(409).json({ message: 'This viewing has expired or changed. Refresh to check.' })
  void notifyAccount(student ? viewing.landlord_id : viewing.student_id?._id,
    'Viewing ' + status, `Your viewing for ${viewingTime(viewing.requested_date)} was ${status}.`, '/dashboard/viewings')
  res.json(viewing)
}
