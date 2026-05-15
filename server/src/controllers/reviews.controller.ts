import { Response } from 'express'
import Review from '../models/Review'
import Listing from '../models/Listing'
import Viewing from '../models/Viewing'
import { AuthRequest } from '../middleware/auth'

export async function getListingReviews(req: AuthRequest, res: Response) {
  try {
    const reviews = await Review.find({ listing_id: req.params.id })
      .populate('student_id', 'full_name')
      .sort({ createdAt: -1 })

    const avg = reviews.length
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : null

    res.json({ reviews, avg, total: reviews.length })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function createReview(req: AuthRequest, res: Response) {
  try {
    const { listing_id } = req.params
    const student_id = req.user!.id

    const existing = await Review.findOne({ listing_id, student_id })
    if (existing) return res.status(400).json({ message: 'You have already reviewed this listing' })

    const listing = await Listing.findById(listing_id)
    if (!listing) return res.status(404).json({ message: 'Listing not found' })

    const viewing = await Viewing.findOne({
      listing_id,
      student_id,
      status: 'confirmed',
      requested_date: { $lte: new Date() },
    })
    if (!viewing) {
      return res.status(403).json({ message: 'You can review after a confirmed viewing date has passed' })
    }

    const {
      rating,
      accuracy_rating,
      responsiveness_rating,
      value_rating,
      safety_rating,
      comment,
      hidden_fees_reported = false,
      room_matched_photos = true,
      safe_area = true,
    } = req.body

    const review = await Review.create({
      listing_id,
      landlord_id: listing.landlord_id,
      student_id,
      viewing_id: viewing._id,
      rating,
      accuracy_rating,
      responsiveness_rating,
      value_rating,
      safety_rating,
      comment,
      hidden_fees_reported,
      room_matched_photos,
      safe_area,
    })

    await review.populate('student_id', 'full_name')
    res.status(201).json(review)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
