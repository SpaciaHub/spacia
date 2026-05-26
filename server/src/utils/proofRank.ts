import { ListerTrustSummary } from './listerTrust'

export interface ProofRank {
  score: number
  tier: 'High Trust' | 'Strong' | 'Needs Review' | 'Risky'
  reasons: string[]
  warnings: string[]
}

function daysSince(value?: Date | string) {
  if (!value) return 999
  return Math.floor((Date.now() - new Date(value).getTime()) / 86400000)
}

function hasTour(listing: any) {
  return Boolean(
    listing.has_360_tour ||
    listing.tour_url ||
    listing.tour_photos?.length
  )
}

function proofCount(listing: any) {
  return Object.values(listing.room_proof ?? {}).filter(Boolean).length
}

function hasFullFees(listing: any) {
  return Number(listing.total_move_in_cost || 0) > 0 && Number(listing.price_per_year || 0) > 0
}

function tier(score: number): ProofRank['tier'] {
  if (score >= 85) return 'High Trust'
  if (score >= 70) return 'Strong'
  if (score >= 50) return 'Needs Review'
  return 'Risky'
}

export function buildProofRank(listing: any, trust?: ListerTrustSummary): ProofRank {
  let score = 18
  const reasons: string[] = []
  const warnings: string[] = []
  const verification = listing.landlord_id?.verification_status ?? trust?.verification_status
  const confirmedDays = daysSince(listing.availability_confirmed_at)
  const photos = listing.photos?.length ?? 0
  const proof = proofCount(listing)

  if (listing.suspicious) {
    score -= 35
    warnings.push('Flagged suspicious by Spacia')
  }

  if (listing.is_demo) {
    score -= 10
    warnings.push('Pilot demo listing')
  }

  if (verification === 'verified') {
    score += 16
    reasons.push('Lister identity verified')
  } else if (verification === 'pending') {
    score += 8
    warnings.push('Lister verification pending')
  } else {
    score -= 8
    warnings.push('Lister is not verified yet')
  }

  if ((trust?.unresolved_reports ?? 0) === 0) {
    score += 10
    reasons.push('No open trust reports')
  } else {
    score -= Math.min(30, (trust?.unresolved_reports ?? 0) * 15)
    warnings.push(`${trust?.unresolved_reports} open trust report${trust?.unresolved_reports === 1 ? '' : 's'}`)
  }

  if (confirmedDays <= 3) {
    score += 12
    reasons.push(confirmedDays === 0 ? 'Availability confirmed today' : `Availability confirmed ${confirmedDays} days ago`)
  } else if (confirmedDays <= 14) {
    score += 8
    reasons.push('Recently confirmed available')
  } else {
    score -= 15
    warnings.push('Availability is stale')
  }

  if (hasFullFees(listing)) {
    score += 10
    reasons.push('Full move-in cost disclosed')
  } else {
    score -= 8
    warnings.push('Move-in cost is incomplete')
  }

  if ((listing.agency_fee ?? 0) === 0) {
    score += 4
    reasons.push('No agency fee listed')
  }

  if (photos >= 5) {
    score += 8
    reasons.push('Strong photo coverage')
  } else if (photos >= 3) {
    score += 7
    reasons.push('Photos available')
  } else {
    score -= 8
    warnings.push('Needs more photos')
  }

  if (hasTour(listing)) {
    score += 9
    reasons.push('3D/360 tour available')
  } else {
    warnings.push('No 3D/360 tour yet')
  }

  if (proof >= 5) {
    score += 10
    reasons.push('Most room proof areas shown')
  } else if (proof >= 3) {
    score += 7
    reasons.push('Some room proof areas shown')
  } else {
    score -= 8
    warnings.push('Room proof is thin')
  }

  if (listing.proof_verified) {
    score += 10
    reasons.push('Room proof verified by admin')
  } else {
    score -= 8
    warnings.push('Room proof not admin-verified')
  }

  if (listing.visited_by_spacia) {
    score += 14
    reasons.push('Visited by Spacia')
  } else {
    warnings.push('Not visited by Spacia yet')
  }

  if (listing.lister_type === 'direct_owner') {
    score += 5
    reasons.push('Direct owner listing')
  } else if (listing.lister_type === 'landlord') {
    score += 3
    reasons.push('Landlord listing')
  }

  if (trust?.confirmed_viewings) {
    score += Math.min(8, trust.confirmed_viewings * 2)
    reasons.push(`${trust.confirmed_viewings} confirmed viewing${trust.confirmed_viewings === 1 ? '' : 's'}`)
  }

  if (trust?.hidden_fee_reports) {
    score -= Math.min(20, trust.hidden_fee_reports * 8)
    warnings.push('Hidden-fee reports exist')
  }

  const normalized = Math.max(0, Math.min(100, Math.round(score)))

  return {
    score: normalized,
    tier: tier(normalized),
    reasons: reasons.slice(0, 5),
    warnings: warnings.slice(0, 4),
  }
}
