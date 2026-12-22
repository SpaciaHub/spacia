import { savedPhotoCheck } from '../services/ai-proof.service'
import { directory, identify, normalize, schoolFilter } from '../services/schools'
import { Request, Response } from 'express'
import Listing from '../models/Listing'
import PilotWaiver from '../models/PilotWaiver'
import { firstPublication, hasPublicationAccess, enoughPhotos, publicListings, publicationError } from '../services/publication'
import Reservation from '../models/Reservation'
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
let lastExpiryRun = 0
async function expireStaleListings() {
  // A bulk write on every page view is wasteful; once every 10 minutes is plenty.
  if (Date.now() - lastExpiryRun < 10 * 60 * 1000) return
  lastExpiryRun = Date.now()
  await Listing.updateMany(
    { status: 'active', availability_confirmed_at: { $lt: expireCutoff() } },
    { status: 'expired' }
  )
}

// Fields only Spacia (admins, payments, the system) may set. Landlords can never write these.
const PROTECTED_LISTING_FIELDS = [
  '_id', 'landlord_id', 'pilot_status', 'pilot_request', 'views', 'inquiries', 'proof_verified', 'visited_by_spacia', 'is_demo',
  'suspicious', 'ai_proof', 'availability_confirmed_at', 'reconfirm_reminder_sent_at',
  'published_at', 'alerts_processed', 'createdAt', 'updatedAt', '__v', 'total_move_in_cost',
]
const LANDLORD_SETTABLE_STATUSES = ['active', 'pending', 'rented']

function listerEditableFields(body: any) {
  const clean: any = Object.fromEntries(Object.entries(body || {}).filter(([key]) => !key.includes('.') && !key.startsWith('$')))
  for (const field of PROTECTED_LISTING_FIELDS) delete clean[field]
  return clean
}

// A map pin must be a real point inside Nigeria. Sending null clears it.
function locationIssue(body: any) {
  if (!body || body.location === undefined || body.location === null) return ''
  const { lat, lng } = body.location || {}
  const inside = Number.isFinite(lat) && Number.isFinite(lng) && lat >= 4 && lat <= 14 && lng >= 2.5 && lng <= 15
  return inside ? '' : 'Drop the map pin on the property itself, inside Nigeria.'
}

function escapeRegex(text: string) {
  return text.slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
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

export async function getListings(req: Request, res: Response) {
  try {
    await expireStaleListings()

    const {
      search, university, nearest_gate, min_price, max_price, property_type,
      max_total_cost, max_distance, gender_policy, amenities, direct_owner_only,
      sort = 'verified', page = 1, limit = 12,
    } = req.query

    const filter: any = await publicListings()

    const searchText = typeof search === 'string' ? escapeRegex(search) : ''
    const gateText = typeof nearest_gate === 'string' ? escapeRegex(nearest_gate) : ''
    const schools = searchText || university ? await directory() : []
    const exact = identify(schools, String(search || ''))
    if (exact) {
      filter.$or = [{ nearest_university: schoolFilter(exact) }]
    } else if (searchText) {
      const term = normalize(String(search))
      const nearby = term.length < 3 ? [] : schools.filter(s =>
        [s.name, ...s.aliases, ...s.areas, s.city].some(key => normalize(key).includes(term)))
      filter.$or = [
        { nearest_university: { $in: nearby.map(s => s.code) } },
        { title: { $regex: searchText, $options: 'i' } },
        { address: { $regex: searchText, $options: 'i' } },
        { nearest_university: { $regex: searchText, $options: 'i' } },
        { nearest_gate: { $regex: searchText, $options: 'i' } },
        { route_note: { $regex: searchText, $options: 'i' } },
      ]
    }
    if (typeof university === 'string' && university) {
      const campus = identify(schools, university)
      filter.nearest_university = campus ? schoolFilter(campus) : university
    }
    if (gateText) filter.$and = [{ $or: ['nearest_gate', 'address', 'route_note'].map(field =>
      ({ [field]: { $regex: gateText, $options: 'i' } })) }]
    if (req.query.live_only === 'true') filter.is_demo = { $ne: true }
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

    const sortMap: any = {
      verified: { createdAt: -1 },
      newest: { createdAt: -1 },
      price_asc: { price_per_year: 1 },
      price_desc: { price_per_year: -1 },
      total_cost_asc: { total_move_in_cost: 1 },
      closest: { distance_minutes: 1 },
    }

    const pageSize = Math.min(Math.max(Number(limit) || 12, 1), 50)
    const pageNumber = Math.max(Number(page) || 1, 1)
    const skip = (pageNumber - 1) * pageSize

    if (await Listing.exists({ ...filter, is_demo: { $ne: true } })) filter.is_demo = { $ne: true }
    const listings = await Listing.find(filter)
      .populate('landlord_id', 'full_name verification_status avatar_url')
      .sort(sortMap[sort as string] || sortMap.newest)
      .skip(skip)
      .limit(pageSize)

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

    res.json({ listings: trustedListings, total, page: pageNumber, pages: Math.ceil(total / pageSize) })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getListing(req: Request, res: Response) {
  try {
    await expireStaleListings()

    const listing = await Listing.findOne({ _id: req.params.id, ...await publicListings() })
      .populate('landlord_id', 'full_name verification_status avatar_url')

    if (!listing) return res.status(404).json({ message: 'Listing not found' })

    await Listing.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { timestamps: false })
    const [trustedListing] = await attachListerTrust([listing])
    ;(trustedListing as any).is_stale = isStaleListing(trustedListing)
    res.json(trustedListing)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getOwnedListing(req: AuthRequest, res: Response) {
  const listing = await Listing.findOne({ _id: req.params.id, landlord_id: req.user!.id })
  if (!listing) return res.status(404).json({ message: 'Listing not found' })
  res.json(listing)
}

export async function createListing(req: AuthRequest, res: Response) {
  try {
    if (!enoughPhotos(req.body.photos)) {
      return res.status(400).json({ message: 'Upload at least five different photos.' })
    }
    const pinIssue = locationIssue(req.body)
    if (pinIssue) return res.status(400).json({ message: pinIssue })
    if (!Number.isSafeInteger(req.body.rooms_available) || req.body.rooms_available < 1) {
      return res.status(400).json({ message: 'Enter the number of available rooms.' })
    }
    const pilot = req.body.pilot_request === true
    if (pilot && (req.user!.role !== 'agent' || await PilotWaiver.exists({}))) {
      return res.status(409).json({ message: 'The pilot waiver is not available.' })
    }
    const fields = listerEditableFields(req.body)
    const campus = identify(await directory(), String(fields.nearest_university || ''))
    if (!campus) return res.status(400).json({ message: 'Choose a school from the directory.' })
    fields.nearest_university = campus.code
    if (req.user!.role === 'agent') fields.lister_type = 'agent'
    if (pilot) {
      const issue = await publicationError({ landlord_id: req.user!.id, photos: fields.photos, rooms_available: fields.rooms_available })
      if (issue) return res.status(400).json({ message: issue })
    }
    const listing = await Listing.create(withComputedMoveInCost({
      ...fields, ai_proof: await savedPhotoCheck(req.user!.id, fields.photos), pilot_status: pilot ? 'requested' : undefined,
      landlord_id: req.user!.id,
      status: 'pending',
      availability_confirmed_at: new Date(),
    }))
    res.status(201).json(listing)
  } catch (err: any) {
    if (err.name === 'ValidationError') return res.status(400).json({ message: 'Check the rent, fees, location and room details.' })
    res.status(500).json({ message: 'Server error' })
  }
}

export async function updateListing(req: AuthRequest, res: Response) {
  try {
    const current = await Listing.findOne({ _id: req.params.id, landlord_id: req.user!.id })
    if (!current) return res.status(404).json({ message: 'Listing not found' })

    const fields = listerEditableFields(req.body)
    if (fields.nearest_university !== undefined && fields.nearest_university !== current.nearest_university) {
      const campus = identify(await directory(), String(fields.nearest_university || ''))
      if (!campus) return res.status(400).json({ message: 'Choose a school from the directory.' })
      fields.nearest_university = campus.code
    }
    if (req.user!.role === 'agent') fields.lister_type = 'agent'
    if (fields.photos !== undefined && !enoughPhotos(fields.photos)) {
      return res.status(400).json({ message: 'Upload at least five different photos.' })
    }
    const pinIssue = locationIssue(fields)
    if (pinIssue) return res.status(400).json({ message: pinIssue })
    // The edit form always sends the pin; leave it alone when it hasn't moved.
    const pinned = current.location?.lat !== undefined && current.location?.lat !== null
    if (fields.location !== undefined && (fields.location
      ? pinned && fields.location.lat === current.location!.lat && fields.location.lng === current.location!.lng
      : !pinned)) delete fields.location
    const nextBody = withComputedMoveInCost({
      price_per_year: current.price_per_year, transport_cost: current.transport_cost,
      agency_fee: current.agency_fee, agreement_fee: current.agreement_fee,
      caution_fee: current.caution_fee, service_charge: current.service_charge,
      other_fees: current.other_fees, ...fields,
    })
    if (nextBody.status !== undefined) {
      // Flagged listings stay flagged until an admin clears them; landlords can't pick admin statuses.
      if (current.pilot_status === 'requested' || current.status === 'flagged' || !LANDLORD_SETTABLE_STATUSES.includes(nextBody.status)) {
        delete nextBody.status
      } else if (nextBody.status === 'active' && current.status !== 'active' && !(await hasPublicationAccess(req.params.id))) {
        nextBody.status = 'pending'
      }
    }

    if (nextBody.status === 'active') Object.assign(nextBody, firstPublication(current))
    const photosChanged = fields.photos && (fields.photos.length !== current.photos.length ||
      fields.photos.some((url: string, i: number) => url !== current.photos[i]))
    if (photosChanged) nextBody.ai_proof = await savedPhotoCheck(req.user!.id, fields.photos, current)
    const previousStatus = current.status
    const firstPin = !pinned
    current.set(nextBody)
    if (current.status === 'active') {
      const issue = await publicationError(current)
      if (issue) return res.status(400).json({ message: issue })
    }
    // Pinning a listing on the map for the first time only adds detail, so it keeps its checks.
    // Moving an existing pin counts as a material edit, like changing the address.
    const materialEdit = current.modifiedPaths().some(path =>
      !['status', 'availability_date', 'rooms_available'].includes(path) && !(firstPin && path.startsWith('location')))
    const listing = await Listing.findOneAndUpdate(
      { _id: current._id, landlord_id: req.user!.id, status: previousStatus, updatedAt: current.updatedAt },
      materialEdit ? { $set: { ...nextBody, proof_verified: false, visited_by_spacia: false } } : nextBody,
      { new: true, runValidators: true }
    )
    if (!listing) return res.status(409).json({ message: 'Listing changed. Refresh and try again.' })
    res.json(listing)
  } catch (err: any) {
    if (err.name === 'ValidationError') return res.status(400).json({ message: 'Check the rent, fees, location and room details.' })
    res.status(500).json({ message: 'Server error' })
  }
}

export async function deleteListing(req: AuthRequest, res: Response) {
  try {
    if (await Reservation.exists({ listing_id: req.params.id, landlord_id: req.user!.id, status: { $in: ['held', 'processing'] } })) {
      return res.status(409).json({ message: 'Resolve existing reservations before deleting this listing.' })
    }
    if (await Payment.exists({ listing_id: req.params.id, user_id: req.user!.id, status: 'pending' })) {
      return res.status(409).json({ message: 'Resolve the pending checkout before deleting.' })
    }
    await Listing.findOneAndDelete({ _id: req.params.id, landlord_id: req.user!.id })
    res.json({ message: 'Listing deleted' })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function getMyListings(req: AuthRequest, res: Response) {
  try {
    await expireStaleListings()

    const listings = await Listing.find({ landlord_id: req.user!.id }).sort({ createdAt: -1 }).lean()
    const payments = await Payment.distinct('listing_id', { user_id: req.user!.id, status: 'success' })
    const paid = new Set(payments.map(String))
    res.json(listings.map(listing => ({ ...listing, fee_paid: paid.has(String(listing._id)) })))
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}

export async function confirmAvailability(req: AuthRequest, res: Response) {
  try {
    const listing = await Listing.findOne({ _id: req.params.id, landlord_id: req.user!.id })
    if (!listing) return res.status(404).json({ message: 'Listing not found' })

    const update: any = { availability_confirmed_at: new Date() }
    if (listing.status !== 'flagged' && (listing.status === 'active' || await hasPublicationAccess(listing._id))) {
      const issue = await publicationError(listing)
      if (issue) return res.status(400).json({ message: issue })
      Object.assign(update, firstPublication(listing))
      update.status = 'active'
    }

    const updated = await Listing.findOneAndUpdate(
      { _id: listing._id, status: listing.status, rooms_available: listing.rooms_available },
      update,
      { new: true }
    )
    if (!updated) return res.status(409).json({ message: 'Listing changed. Refresh and try again.' })
    res.json(updated)
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
}
