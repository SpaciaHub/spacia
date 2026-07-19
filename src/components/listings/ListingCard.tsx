'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import {
  AlertTriangle,
  BadgeCheck,
  Bookmark,
  Camera,
  Clock,
  MapPin,
  Route,
  ShieldCheck,
  Star,
} from 'lucide-react'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

export interface ListingData {
  _id: string
  title: string
  property_type: string
  price_per_year: number
  agency_fee?: number
  agreement_fee?: number
  caution_fee?: number
  service_charge?: number
  other_fees?: number
  total_move_in_cost?: number
  lister_type?: 'direct_owner' | 'landlord' | 'agent'
  distance_minutes: number
  address: string
  nearest_university: string
  nearest_gate?: string
  transport_cost?: number
  route_note?: string
  room_proof?: Partial<Record<'bedroom' | 'bathroom' | 'kitchen' | 'entrance' | 'water_source' | 'meter', boolean>>
  has_360_tour: boolean
  tour_photos?: string[]
  tour_url?: string
  photos: string[]
  landlord_id?: { verification_status?: string; trust_summary?: ListerTrustSummary }
  updatedAt?: string
  availability_confirmed_at?: string
  proof_verified?: boolean
  visited_by_spacia?: boolean
  is_demo?: boolean
  suspicious?: boolean
  trust_summary?: ListerTrustSummary
  proof_rank?: ProofRank
}

interface ListerTrustSummary {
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

interface ProofRank {
  score: number
  tier: 'High Trust' | 'Strong' | 'Needs Review' | 'Risky'
  reasons: string[]
  warnings: string[]
}

const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

const LISTER_LABELS: Record<string, string> = {
  direct_owner: 'Direct owner',
  landlord: 'Landlord',
  agent: 'Agent',
}

function formatPrice(value: number) {
  return value.toLocaleString('en-NG')
}

function money(value: number) {
  return `NGN ${formatPrice(value)}`
}

function areaFromAddress(address: string) {
  const pieces = address.split(',').map((piece) => piece.trim()).filter(Boolean)
  return pieces.slice(0, 2).join(', ') || address
}

function daysSince(value?: string) {
  if (!value) return 99
  return Math.floor((Date.now() - new Date(value).getTime()) / 86400000)
}

function formatConfirmedAt(value?: string) {
  const days = daysSince(value)
  if (days <= 0) return 'Confirmed today'
  if (days === 1) return 'Confirmed yesterday'
  if (days < 8) return `Confirmed ${days} days ago`
  return `Last confirmed ${days} days ago`
}

function freshnessChip(value?: string) {
  const days = daysSince(value)
  if (days <= 3) return { label: days <= 0 ? 'Fresh today' : `Fresh ${days}d`, className: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300' }
  if (days <= 7) return { label: `Checked ${days}d`, className: 'border-indigo-500/25 bg-indigo-500/10 text-indigo-300' }
  return { label: `Stale ${days}d`, className: 'border-amber-500/25 bg-amber-500/10 text-amber-300' }
}

function inspectionScore(listing: ListingData, verified: boolean) {
  const proofCount = Object.values(listing.room_proof ?? {}).filter(Boolean).length
  const freshEnough = daysSince(listing.availability_confirmed_at ?? listing.updatedAt) <= 14

  return Math.min(
    100,
    (verified ? 20 : 0) +
      (listing.total_move_in_cost ? 15 : 0) +
      (listing.photos?.length >= 5 ? 15 : 0) +
      (listing.tour_photos?.length || listing.tour_url || listing.has_360_tour ? 15 : 0) +
      (listing.lister_type === 'direct_owner' || listing.lister_type === 'landlord' ? 10 : 0) +
      (listing.nearest_gate ? 10 : 0) +
      Math.min(15, proofCount * 3) +
      (listing.proof_verified ? 10 : 0) +
      (freshEnough ? 10 : 0),
  )
}

function proofStyles(score: number) {
  if (score >= 85) return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
  if (score >= 70) return 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300'
  if (score >= 50) return 'border-amber-500/30 bg-amber-500/10 text-amber-300'
  return 'border-red-500/30 bg-red-500/10 text-red-300'
}

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

export default function ListingCard({
  listing,
  initialSaved = false,
}: {
  listing: ListingData
  initialSaved?: boolean
}) {
  const { user } = useAuth()
  const verified = listing.landlord_id?.verification_status === 'verified'
  const trust = listing.landlord_id?.trust_summary ?? listing.trust_summary
  const totalMoveInCost = listing.total_move_in_cost ?? listing.price_per_year
  const proofRank = listing.proof_rank ?? {
    score: inspectionScore(listing, verified),
    tier: inspectionScore(listing, verified) >= 85 ? 'High Trust' : inspectionScore(listing, verified) >= 70 ? 'Strong' : inspectionScore(listing, verified) >= 50 ? 'Needs Review' : 'Risky',
    reasons: [],
    warnings: [],
  } satisfies ProofRank
  const fresh = freshnessChip(listing.availability_confirmed_at)
  const hasTour = Boolean(listing.tour_photos?.length || listing.tour_url || listing.has_360_tour)
  const noAgencyFee = (listing.agency_fee ?? 0) === 0
  const [saved, setSaved] = useState(initialSaved)
  const [saving, setSaving] = useState(false)

  async function toggleSave() {
    if (!user || saving) return
    setSaving(true)
    try {
      const { saved: nowSaved } = await api.saved.toggle(listing._id)
      setSaved(nowSaved)
    } catch {
    } finally {
      setSaving(false)
    }
  }

  return (
    <article className="group grid overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 transition-colors hover:border-zinc-700 lg:grid-cols-[240px_minmax(0,1fr)_220px]">
      <div className="relative h-48 bg-zinc-800 lg:h-full">
        <Link href={`/listings/${listing._id}`} className="absolute inset-0">
          {listing.photos?.[0] ? (
            <Image
              src={listing.photos[0]}
              alt={listing.title}
              fill
              sizes="(min-width: 1024px) 220px, 100vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="h-full w-full bg-zinc-800" />
          )}
          <span className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-black/25" />
        </Link>

        <div className="absolute left-3 top-3 flex max-w-[calc(100%-4rem)] flex-wrap gap-1.5">
          <span className={cx('inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold backdrop-blur', proofStyles(proofRank.score))}>
            <BadgeCheck className="h-3 w-3" />
            {proofRank.score}% trust
          </span>
          {hasTour && (
            <span className="inline-flex items-center gap-1 rounded-md border border-indigo-500/25 bg-zinc-950/80 px-2 py-1 text-[11px] font-semibold text-indigo-200 backdrop-blur">
              <Camera className="h-3 w-3" />
              360
            </span>
          )}
        </div>

        {user?.role === 'student' && (
          <button
            onClick={toggleSave}
            disabled={saving}
            aria-label={saved ? 'Unsave listing' : 'Save listing'}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-md border border-white/15 bg-zinc-950/80 text-zinc-300 backdrop-blur transition-colors hover:bg-zinc-900 hover:text-white disabled:opacity-60"
          >
            <Bookmark className={cx('h-4 w-4', saved && 'fill-indigo-300 text-indigo-300')} />
          </button>
        )}

        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap gap-1.5">
          {noAgencyFee && (
            <span className="rounded-md bg-emerald-400 px-2 py-1 text-[11px] font-bold text-zinc-950">
              No agency fee
            </span>
          )}
          {listing.visited_by_spacia && (
            <span className="rounded-md bg-white px-2 py-1 text-[11px] font-bold text-zinc-950">
              Spacia visited
            </span>
          )}
          {listing.is_demo && (
            <span className="rounded-md bg-amber-300 px-2 py-1 text-[11px] font-bold text-zinc-950">
              Pilot
            </span>
          )}
        </div>
      </div>

      <div className="flex min-w-0 flex-col justify-between gap-4 p-4">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-zinc-500">{TYPE_LABELS[listing.property_type] ?? listing.property_type}</span>
            {listing.lister_type && (
              <span className="rounded-md bg-zinc-800 px-2 py-1 font-medium text-zinc-300">
                {LISTER_LABELS[listing.lister_type] ?? listing.lister_type}
              </span>
            )}
            {verified && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-1 font-semibold text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                Verified
              </span>
            )}
            {listing.suspicious && (
              <span className="font-semibold text-red-300">Needs review</span>
            )}
          </div>

          <Link href={`/listings/${listing._id}`} className="block">
            <h2 className="line-clamp-2 text-base font-semibold leading-6 text-white transition-colors group-hover:text-indigo-200">
              {listing.title}
            </h2>
          </Link>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{areaFromAddress(listing.address)}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {listing.distance_minutes} min walk
            </span>
            {listing.nearest_gate && (
              <span className="inline-flex items-center gap-1">
                <Route className="h-3.5 w-3.5" />
                {listing.nearest_gate}
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-2 text-xs sm:grid-cols-2 xl:grid-cols-4">
          <span className={cx('inline-flex items-center gap-1 rounded-md border px-2.5 py-2 font-medium', fresh.className)}>
            <Clock className="h-3.5 w-3.5" />
            {fresh.label}
          </span>
          <span className={cx(
            'inline-flex items-center gap-1 rounded-md border px-2.5 py-2 font-medium',
            (trust?.unresolved_reports ?? 0) === 0
              ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/25 bg-red-500/10 text-red-300',
          )}>
            <AlertTriangle className="h-3.5 w-3.5" />
            {(trust?.unresolved_reports ?? 0) === 0 ? '0 open reports' : `${trust?.unresolved_reports} reports`}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-2 font-medium text-zinc-400">
            <Star className="h-3.5 w-3.5 text-amber-300" />
            {trust?.rating ? `${trust.rating}/5 rating` : 'No ratings yet'}
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-2 font-medium text-zinc-400">
            <ShieldCheck className="h-3.5 w-3.5 text-indigo-300" />
            {trust?.trust_score ?? proofRank.score}% lister trust
          </span>
        </div>

        <p className="text-xs leading-5 text-zinc-500">
          {formatConfirmedAt(listing.availability_confirmed_at)}
          {listing.transport_cost ? ` / ${money(listing.transport_cost)} transport` : ''}
        </p>
      </div>

      <aside className="flex flex-col justify-between gap-4 border-t border-zinc-800 bg-zinc-950 p-4 lg:border-l lg:border-t-0">
        <div>
          <p className="text-xs font-medium text-zinc-500">Annual rent</p>
          <p className="mt-1 text-xl font-bold text-white">{money(listing.price_per_year)}</p>
          <p className="mt-2 text-xs font-semibold text-emerald-300">{money(totalMoveInCost)} move-in</p>
        </div>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          <button
            type="button"
            onClick={toggleSave}
            disabled={!user || saving}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-50 lg:hidden"
          >
            <Bookmark className={cx('h-4 w-4', saved && 'fill-indigo-300 text-indigo-300')} />
            {saved ? 'Saved' : 'Save'}
          </button>
          <Link
            href={`/listings/${listing._id}`}
            className="inline-flex items-center justify-center rounded-md bg-white px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-200"
          >
            View details
          </Link>
        </div>
      </aside>
    </article>
  )
}
