import { photoEvidence, type Scan } from '@/lib/photoEvidence'

// Shared labels and small helpers for the listings pages.

export const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

export const LISTER_LABELS: Record<string, string> = {
  direct_owner: 'Direct owner',
  landlord: 'Landlord',
  agent: 'Agent',
}

export const GENDER_LABELS: Record<string, string> = {
  mixed: 'Mixed',
  female_only: 'Female only',
  male_only: 'Male only',
}

export type Tone = 'good' | 'ok' | 'warn' | 'bad'

export const TONE_COLOR: Record<Tone, string> = {
  good: 'var(--ls-good)',
  ok: 'var(--sp-ink)',
  warn: 'var(--ls-warn)',
  bad: 'var(--ls-bad)',
}

export function naira(n: number) {
  return `₦${Math.round(n).toLocaleString('en-NG')}`
}

// ₦450,000 → ₦450K, ₦1,250,000 → ₦1.25M
export function nairaShort(n: number) {
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 2).replace(/\.?0+$/, '')}M`
  if (n >= 1_000) return `₦${Math.round(n / 1_000)}K`
  return naira(n)
}

export function areaFromAddress(address: string) {
  return address.split(',')[0]?.trim() || address
}

export function daysSince(value?: string) {
  if (!value) return null
  return Math.floor((Date.now() - new Date(value).getTime()) / 86400000)
}

export function freshness(value?: string): { label: string; tone: Tone } {
  const days = daysSince(value)
  if (days === null) return { label: 'Availability not confirmed', tone: 'warn' }
  if (days <= 0) return { label: 'Confirmed available today', tone: 'good' }
  if (days === 1) return { label: 'Confirmed available yesterday', tone: 'good' }
  if (days <= 3) return { label: `Confirmed ${days} days ago`, tone: 'good' }
  if (days <= 7) return { label: `Checked ${days} days ago`, tone: 'ok' }
  return { label: `Last checked ${days} days ago`, tone: 'warn' }
}

export function freshnessShort(value?: string): { label: string; tone: Tone } {
  const days = daysSince(value)
  if (days === null) return { label: 'Unconfirmed', tone: 'warn' }
  if (days <= 0) return { label: 'Fresh today', tone: 'good' }
  if (days <= 3) return { label: `Fresh ${days}d`, tone: 'good' }
  if (days <= 7) return { label: `Checked ${days}d`, tone: 'ok' }
  return { label: `Stale ${days}d`, tone: 'warn' }
}

export interface ProofRank {
  score: number
  tier: 'High Trust' | 'Strong' | 'Needs Review' | 'Risky'
  reasons: string[]
  warnings: string[]
}

export interface ScoreInput {
  ai_proof?: Scan
  room_proof?: Partial<Record<string, boolean>>
  availability_confirmed_at?: string
  updatedAt?: string
  total_move_in_cost?: number
  photos?: string[]
  tour_photos?: string[]
  has_360_tour?: boolean
  lister_type?: string
  nearest_gate?: string
  proof_verified?: boolean
  proof_rank?: ProofRank
}

// Same fallback as before: used only when the server sends no proof_rank.
export function proofRankOf(listing: ScoreInput, verified: boolean): ProofRank {
  if (listing.proof_rank) return listing.proof_rank
  const proofCount = photoEvidence(listing).size
  const updatedDays = daysSince(listing.availability_confirmed_at) ?? daysSince(listing.updatedAt) ?? 99
  const score = Math.min(
    100,
    (verified ? 20 : 0) +
      (listing.total_move_in_cost ? 15 : 0) +
      ((listing.photos?.length ?? 0) >= 5 ? 15 : 0) +
      (listing.tour_photos?.length || listing.has_360_tour ? 15 : 0) +
      (listing.lister_type === 'direct_owner' || listing.lister_type === 'landlord' ? 10 : 0) +
      (listing.nearest_gate ? 10 : 0) +
      Math.min(15, proofCount * 3) +
      (listing.proof_verified ? 10 : 0) +
      (updatedDays <= 14 ? 10 : 0),
  )
  return {
    score,
    tier: score >= 85 ? 'High Trust' : score >= 70 ? 'Strong' : score >= 50 ? 'Needs Review' : 'Risky',
    reasons: [],
    warnings: [],
  }
}

export function proofTone(score: number): Tone {
  if (score >= 85) return 'good'
  if (score >= 70) return 'ok'
  if (score >= 50) return 'warn'
  return 'bad'
}
