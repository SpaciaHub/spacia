import { Response } from 'express'
import Review from '../models/Review'
import Listing from '../models/Listing'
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

    const { rating, accuracy_rating, responsiveness_rating, value_rating, safety_rating, comment } = req.body

    const review = await Review.create({
      listing_id,
      landlord_id: listing.landlord_id,
      student_id,
      rating,
      accuracy_rating,
      responsiveness_rating,
      value_rating,
      safety_rating,
      comment,
    })

    await review.populate('student_id', 'full_name')
    res.status(201).json(review)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
