import { Request, Response } from 'express'
import Listing from '../models/Listing'
import { AuthRequest } from '../middleware/auth'

export async function getListings(req: Request, res: Response) {
  try {
    const {
      university, min_price, max_price, property_type,
      max_distance, gender_policy, amenities, verified_only,
      sort = 'verified', page = 1, limit = 12,
    } = req.query

    const filter: any = { status: 'active' }

    if (university) filter.nearest_university = university
    if (property_type) filter.property_type = property_type
    if (gender_policy) filter.gender_policy = gender_policy
    if (min_price || max_price) {
      filter.price_per_year = {}
      if (min_price) filter.price_per_year.$gte = Number(min_price)
      if (max_price) filter.price_per_year.$lte = Number(max_price)
    }
    if (max_distance) filter.distance_minutes = { $lte: Number(max_distance) }
    if (amenities) filter.amenities = { $all: (amenities as string).split(',') }

    const sortMap: any = {
      verified: { 'landlord.verification_status': -1, createdAt: -1 },
      newest: { createdAt: -1 },
      price_asc: { price_per_year: 1 },
      price_desc: { price_per_year: -1 },
      closest: { distance_minutes: 1 },
    }

    const skip = (Number(page) - 1) * Number(limit)

    const listings = await Listing.find(filter)
      .populate('landlord_id', 'full_name verification_status avatar_url')
      .sort(sortMap[sort as string] || sortMap.verified)
      .skip(skip)
      .limit(Number(limit))

    const total = await Listing.countDocuments(filter)

    res.json({ listings, total, page: Number(page), pages: Math.ceil(total / Number(limit)) })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getListing(req: Request, res: Response) {
  try {
    const listing = await Listing.findById(req.params.id)
      .populate('landlord_id', 'full_name verification_status avatar_url phone')

    if (!listing) return res.status(404).json({ message: 'Listing not found' })

    await Listing.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } })
    res.json(listing)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function createListing(req: AuthRequest, res: Response) {
  try {
    const listing = await Listing.create({ ...req.body, landlord_id: req.user!.id })
    res.status(201).json(listing)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function updateListing(req: AuthRequest, res: Response) {
  try {
    const listing = await Listing.findOneAndUpdate(
      { _id: req.params.id, landlord_id: req.user!.id },
      req.body,
      { new: true }
    )
    if (!listing) return res.status(404).json({ message: 'Listing not found' })
    res.json(listing)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function deleteListing(req: AuthRequest, res: Response) {
  try {
    await Listing.findOneAndDelete({ _id: req.params.id, landlord_id: req.user!.id })
    res.json({ message: 'Listing deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getMyListings(req: AuthRequest, res: Response) {
  try {
    const listings = await Listing.find({ landlord_id: req.user!.id }).sort({ createdAt: -1 })
    res.json(listings)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
