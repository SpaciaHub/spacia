import { ClientSession } from 'mongoose'
import User from '../models/User'

import Payment from '../models/Payment'
import PilotWaiver from '../models/PilotWaiver'

export async function hasPublicationAccess(listingId: unknown) {
  return Boolean(await Payment.exists({ listing_id: listingId, status: 'success' }) || await PilotWaiver.exists({ listing_id: listingId }))
}

export function enoughPhotos(value: unknown) {
  if (!Array.isArray(value)) return false
  const photos = new Set<string>()
  for (const photo of value) {
    if (typeof photo !== 'string') return false
    try {
      const url = new URL(photo)
      if (url.protocol !== 'https:') return false
      photos.add(url.origin + url.pathname)
    } catch {
      return false
    }
  }
  return photos.size >= 5
}

const verified = {
  role: { $in: ['landlord', 'agent'] }, is_active: true, verification_status: 'verified',
}

export async function publicationError(listing: { landlord_id: unknown; photos: string[]; rooms_available: number }, session?: ClientSession) {
  if (!enoughPhotos(listing.photos)) return 'Upload at least five different photos.'
  if (!(listing.rooms_available > 0)) return 'There are no available rooms.'
  const owner = await User.exists({ ...verified, _id: listing.landlord_id }).session(session ?? null)
  return owner ? null : 'Complete account verification before publishing.'
}

// Apply visibility before pagination, including when an owner is later suspended.
export async function publicListings(ownerId?: unknown) {
  const owners = await User.distinct('_id', ownerId ? { ...verified, _id: ownerId } : verified)
  return {
    status: 'active',
    landlord_id: { $in: owners },
    rooms_available: { $gt: 0 },
    'photos.4': { $exists: true },
    $expr: { $gte: [{ $size: { $setUnion: [{ $ifNull: ['$photos', []] }, []] } }, 5] },
  }
}

// Persist the first publication with the activation itself. Edits and reconfirmations
// must never create another round of alerts for the same listing.
export function firstPublication(listing: { published_at?: Date; is_demo: boolean; status: string }) {
  return listing.is_demo || listing.published_at || listing.status !== 'pending'
    ? {} : { published_at: new Date(), alerts_processed: false }
}
