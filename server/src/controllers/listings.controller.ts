import { Request, Response } from 'express'
import Listing from '../models/Listing'
import User from '../models/User'
import Payment from '../models/Payment'
import { AuthRequest } from '../middleware/auth'
import { attachListerTrust } from '../utils/listerTrust'

const DAY_MS = 24 * 60 * 60 * 1000
const STALE_DAYS = 30   // older than this → still shown, but flagged + demoted in search
const EXPIRE_DAYS = 60  // older than this → hidden (treated as abandoned)

function staleCutoff() {
  return new Date(Date.now() - STALE_DAYS * DAY_MS)
}
function expireCutoff() {
  return new Date(Date.now() - EXPIRE_DAYS * DAY_MS)
}

export function isStaleListing(listing: any) {
  const t = listing.availability_confirmed_at ? new Date(listing.availability_confirmed_at).getTime() : 0
  return !t || t < staleCutoff().getTime()
}

// Only hide listings confirmed long ago (truly abandoned). Stale-but-recent
// listings stay visible and are demoted/flagged instead of vanishing.
async function expireStaleListings() {
  await Listing.updateMany(
    { status: 'active', availability_confirmed_at: { $lt: expireCutoff() } },
    { status: 'expired' }
  )
}

function withComputedMoveInCost(body: any) {
  const price = Number(body.price_per_year || 0)
  const agency = Number(body.agency_fee || 0)
  const agreement = Number(body.agreement_fee || 0)
  const caution = Number(body.caution_fee || 0)
  const service = Number(body.service_charge || 0)
  const other = Number(body.other_fees || 0)

  return {
    ...body,
    price_per_year: price,
    transport_cost: Number(body.transport_cost || 0),
    agency_fee: agency,
    agreement_fee: agreement,
    caution_fee: caution,
    service_charge: service,
    other_fees: other,
    total_move_in_cost: price + agency + agreement + caution + service + other,
  }
}

async function hasSuccessfulListingPayment(listingId: unknown) {
  return Boolean(await Payment.exists({ listing_id: listingId, status: 'success' }))
}

export async function getListings(req: Request, res: Response) {
  try {
    await expireStaleListings()

    const {
      search, university, nearest_gate, min_price, max_price, property_type,
      max_total_cost, max_distance, gender_policy, amenities, verified_only, direct_owner_only,
      sort = 'verified', page = 1, limit = 12,
    } = req.query

    const filter: any = { status: 'active' }

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } },
        { nearest_university: { $regex: search, $options: 'i' } },
        { nearest_gate: { $regex: search, $options: 'i' } },
        { route_note: { $regex: search, $options: 'i' } },
      ]
    }
    if (university) filter.nearest_university = university
    if (nearest_gate) filter.nearest_gate = { $regex: nearest_gate, $options: 'i' }
    if (property_type) {
      const types = (property_type as string).split(',').map((t) => t.trim())
      filter.property_type = types.length === 1 ? types[0] : { $in: types }
    }
    if (gender_policy) filter.gender_policy = gender_policy
    if (min_price || max_price) {
      filter.price_per_year = {}
      if (min_price) filter.price_per_year.$gte = Number(min_price)
      if (max_price) filter.price_per_year.$lte = Number(max_price)
    }
    if (max_total_cost) filter.total_move_in_cost = { $lte: Number(max_total_cost) }
    if (max_distance) filter.distance_minutes = { $lte: Number(max_distance) }
    if (amenities) filter.amenities = { $all: (amenities as string).split(',') }
    if (direct_owner_only === 'true') filter.lister_type = { $in: ['direct_owner', 'landlord'] }

    if (verified_only === 'true') {
      const verifiedLandlords = await User.find({ verification_status: 'verified' }).select('_id')
      filter.landlord_id = { $in: verifiedLandlords.map((u) => u._id) }
    }

    const sortMap: any = {
      verified: { createdAt: -1 },
      newest: { createdAt: -1 },
      price_asc: { price_per_year: 1 },
      price_desc: { price_per_year: -1 },
      total_cost_asc: { total_move_in_cost: 1 },
      closest: { distance_minutes: 1 },
    }

    const skip = (Number(page) - 1) * Number(limit)

    const listings = await Listing.find(filter)
      .populate('landlord_id', 'full_name verification_status avatar_url phone')
      .sort(sortMap[sort as string] || sortMap.newest)
      .skip(skip)
      .limit(Number(limit))

    const total = await Listing.countDocuments(filter)
    const trustedListings = await attachListerTrust(listings)
    trustedListings.forEach((l: any) => { l.is_stale = isStaleListing(l) })

    if (sort === 'verified') {
      trustedListings.sort((a: any, b: any) => {
        const aVerified = a.landlord_id?.verification_status === 'verified' ? 1 : 0
        const bVerified = b.landlord_id?.verification_status === 'verified' ? 1 : 0
        const aFresh = a.availability_confirmed_at ? new Date(a.availability_confirmed_at).getTime() : 0
        const bFresh = b.availability_confirmed_at ? new Date(b.availability_confirmed_at).getTime() : 0

        return (
          (a.is_stale ? 1 : 0) - (b.is_stale ? 1 : 0) ||
          (b.proof_rank?.score ?? 0) - (a.proof_rank?.score ?? 0) ||
          bVerified - aVerified ||
          (b.trust_summary?.trust_score ?? 0) - (a.trust_summary?.trust_score ?? 0) ||
          bFresh - aFresh
        )
      })
    }

    res.json({ listings: trustedListings, total, page: Number(page), pages: Math.ceil(total / Number(limit)) })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getListing(req: Request, res: Response) {
  try {
    await expireStaleListings()

    const listing = await Listing.findById(req.params.id)
      .populate('landlord_id', 'full_name verification_status avatar_url phone')

    if (!listing) return res.status(404).json({ message: 'Listing not found' })

    await Listing.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } })
    const [trustedListing] = await attachListerTrust([listing])
    ;(trustedListing as any).is_stale = isStaleListing(trustedListing)
    res.json(trustedListing)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function createListing(req: AuthRequest, res: Response) {
  try {
    const listing = await Listing.create(withComputedMoveInCost({
      ...req.body,
      landlord_id: req.user!.id,
      status: 'pending',
      availability_confirmed_at: new Date(),
    }))
    res.status(201).json(listing)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function updateListing(req: AuthRequest, res: Response) {
  try {
    const nextBody = withComputedMoveInCost(req.body)
    if (nextBody.status === 'active' && !(await hasSuccessfulListingPayment(req.params.id))) {
      nextBody.status = 'pending'
    }

    const listing = await Listing.findOneAndUpdate(
      { _id: req.params.id, landlord_id: req.user!.id },
      nextBody,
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
    await expireStaleListings()

    const listings = await Listing.find({ landlord_id: req.user!.id }).sort({ createdAt: -1 })
    res.json(listings)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function confirmAvailability(req: AuthRequest, res: Response) {
  try {
    const listing = await Listing.findOne({ _id: req.params.id, landlord_id: req.user!.id })
    if (!listing) return res.status(404).json({ message: 'Listing not found' })

    const update: any = { availability_confirmed_at: new Date() }
    if (listing.status === 'active' || await hasSuccessfulListingPayment(listing._id)) {
      update.status = 'active'
    }

    const updated = await Listing.findByIdAndUpdate(
      listing._id,
      update,
      { new: true }
    )
    res.json(updated)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
