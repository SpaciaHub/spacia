import Listing from '../models/Listing'
import Report from '../models/Report'
import { hasPublicationAccess, publicationError } from '../services/publication'

const SERIOUS_REASONS = ['scam', 'fake_listing', 'already_rented', 'unsafe_agent', 'photos_dont_match']
const AUTO_FLAG_THRESHOLD = 2

export function isSeriousReport(reason: string) {
  return SERIOUS_REASONS.includes(reason)
}

export async function applyReportConsequences(listingId?: unknown, reason?: string, confirmed = false) {
  if (!listingId) return ''

  // Count distinct reporters, so one account can't take a listing down on its own.
  const seriousOpenReports = (await Report.distinct('reporter_id', {
    reported_listing_id: listingId,
    reason: { $in: SERIOUS_REASONS },
    status: { $in: ['pending', 'reviewing'] },
  })).length

  if (confirmed && reason && ['scam', 'fake_listing'].includes(reason)) {
    await Listing.findByIdAndUpdate(listingId, { status: 'flagged' })
    return 'Listing flagged because admin confirmed a scam/fake-listing report.'
  }

  if (seriousOpenReports >= AUTO_FLAG_THRESHOLD) {
    await Listing.findByIdAndUpdate(listingId, { status: 'flagged' })
    return `Listing auto-flagged after ${seriousOpenReports} open serious reports.`
  }

  return seriousOpenReports > 0 ? `${seriousOpenReports} serious report(s) open. Listing remains under review.` : ''
}

export async function restoreListingIfClear(listingId?: unknown) {
  if (!listingId) return ''

  const openSeriousReports = await Report.countDocuments({
    reported_listing_id: listingId,
    reason: { $in: SERIOUS_REASONS },
    status: { $in: ['pending', 'reviewing', 'resolved'] },
  })

  if (openSeriousReports === 0) {
    const listing = await Listing.findById(listingId)
    if (listing?.status === 'flagged' && (listing.is_demo || await hasPublicationAccess(listingId)) && !(await publicationError(listing))) {
      listing.status = 'active'
      await listing.save()
      return 'Listing restored because serious reports were cleared.'
    }
  }

  return ''
}
