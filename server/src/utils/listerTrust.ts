import mongoose from 'mongoose'
import Listing from '../models/Listing'
import Report from '../models/Report'
import Review from '../models/Review'
import User from '../models/User'
import Viewing from '../models/Viewing'
import { buildProofRank, ProofRank } from './proofRank'

export interface ListerTrustSummary {
  rating: number | null
  total_reviews: number
  hidden_fee_reports: number
  unresolved_reports: number
  resolved_reports: number
  active_listings: number
  confirmed_viewings: number
  verification_status: string
  trust_score: number
}

export type { ProofRank }

const EMPTY_SUMMARY: ListerTrustSummary = {
  rating: null,
  total_reviews: 0,
  hidden_fee_reports: 0,
  unresolved_reports: 0,
  resolved_reports: 0,
  active_listings: 0,
  confirmed_viewings: 0,
  verification_status: 'unverified',
  trust_score: 20,
}

function keyOf(id: unknown) {
  return String(id)
}

function score(summary: Omit<ListerTrustSummary, 'trust_score'>) {
  const ratingPoints = summary.rating ? Math.round((summary.rating / 5) * 25) : 0
  const reviewPoints = Math.min(15, summary.total_reviews * 3)
  const viewingPoints = Math.min(15, summary.confirmed_viewings * 2)
  const listingPoints = Math.min(10, summary.active_listings * 2)
  const verificationPoints = summary.verification_status === 'verified' ? 25 : summary.verification_status === 'pending' ? 10 : 0
  const reportPenalty = Math.min(35, summary.unresolved_reports * 12 + summary.hidden_fee_reports * 5)

  return Math.max(0, Math.min(100, 20 + ratingPoints + reviewPoints + viewingPoints + listingPoints + verificationPoints - reportPenalty))
}

export async function buildListerTrustSummaries(ids: Array<mongoose.Types.ObjectId | string>) {
  const objectIds = [...new Set(ids.map(keyOf))]
    .filter(Boolean)
    .map((id) => new mongoose.Types.ObjectId(id))

  const summaries = new Map<string, ListerTrustSummary>()
  objectIds.forEach((id) => summaries.set(keyOf(id), { ...EMPTY_SUMMARY }))

  if (objectIds.length === 0) return summaries

  const [users, reviews, reports, listings, viewings] = await Promise.all([
    User.find({ _id: { $in: objectIds } }).select('verification_status').lean(),
    Review.aggregate([
      { $match: { landlord_id: { $in: objectIds } } },
      {
        $group: {
          _id: '$landlord_id',
          rating: { $avg: '$rating' },
          total_reviews: { $sum: 1 },
          hidden_fee_reports: { $sum: { $cond: ['$hidden_fees_reported', 1, 0] } },
        },
      },
    ]),
    Report.aggregate([
      { $match: { reported_user_id: { $in: objectIds } } },
      {
        $group: {
          _id: '$reported_user_id',
          unresolved_reports: { $sum: { $cond: [{ $in: ['$status', ['pending', 'reviewing']] }, 1, 0] } },
          resolved_reports: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
        },
      },
    ]),
    Listing.aggregate([
      { $match: { landlord_id: { $in: objectIds }, status: 'active' } },
      { $group: { _id: '$landlord_id', active_listings: { $sum: 1 } } },
    ]),
    Viewing.aggregate([
      { $match: { landlord_id: { $in: objectIds }, status: 'confirmed' } },
      { $group: { _id: '$landlord_id', confirmed_viewings: { $sum: 1 } } },
    ]),
  ])

  users.forEach((user) => {
    const id = keyOf(user._id)
    const existing = summaries.get(id) ?? { ...EMPTY_SUMMARY }
    summaries.set(id, { ...existing, verification_status: user.verification_status })
  })

  reviews.forEach((item) => {
    const id = keyOf(item._id)
    const existing = summaries.get(id) ?? { ...EMPTY_SUMMARY }
    summaries.set(id, {
      ...existing,
      rating: item.rating ? Number(item.rating.toFixed(1)) : null,
      total_reviews: item.total_reviews,
      hidden_fee_reports: item.hidden_fee_reports,
    })
  })

  reports.forEach((item) => {
    const id = keyOf(item._id)
    const existing = summaries.get(id) ?? { ...EMPTY_SUMMARY }
    summaries.set(id, {
      ...existing,
      unresolved_reports: item.unresolved_reports,
      resolved_reports: item.resolved_reports,
    })
  })

  listings.forEach((item) => {
    const id = keyOf(item._id)
    const existing = summaries.get(id) ?? { ...EMPTY_SUMMARY }
    summaries.set(id, { ...existing, active_listings: item.active_listings })
  })

  viewings.forEach((item) => {
    const id = keyOf(item._id)
    const existing = summaries.get(id) ?? { ...EMPTY_SUMMARY }
    summaries.set(id, { ...existing, confirmed_viewings: item.confirmed_viewings })
  })

  summaries.forEach((summary, id) => {
    summaries.set(id, { ...summary, trust_score: score(summary) })
  })

  return summaries
}

export async function attachListerTrust<T extends any>(items: T[]) {
  const ids = items
    .map((item: any) => item.landlord_id?._id ?? item.landlord_id)
    .filter(Boolean)

  const summaries = await buildListerTrustSummaries(ids)

  return items.map((item: any) => {
    const plain = typeof item.toObject === 'function' ? item.toObject() : item
    const id = keyOf(plain.landlord_id?._id ?? plain.landlord_id)
    const summary = summaries.get(id)

    if (plain.landlord_id && typeof plain.landlord_id === 'object') {
      plain.landlord_id.trust_summary = summary
    }

    plain.trust_summary = summary
    plain.proof_rank = buildProofRank(plain, summary)
    return plain
  })
}
