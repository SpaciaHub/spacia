'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { MapPin, Clock, Shield, Camera, Bookmark, Star, AlertTriangle } from 'lucide-react'
import { api } from '@/lib/api'
import StampBadge from '@/components/listings/StampBadge'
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

function formatPrice(n: number) {
  return n.toLocaleString('en-NG')
}

function areaFromAddress(address: string) {
  return address.split(',')[0] ?? address
}

function formatUpdatedAt(value?: string) {
  if (!value) return 'Recently updated'
  const days = Math.floor((Date.now() - new Date(value).getTime()) / 86400000)
  if (days <= 0) return 'Updated today'
  if (days === 1) return 'Updated yesterday'
  return `Updated ${days} days ago`
}

function formatConfirmedAt(value?: string) {
  if (!value) return 'Availability not confirmed'
  const days = Math.floor((Date.now() - new Date(value).getTime()) / 86400000)
  if (days <= 0) return 'Confirmed today'
  if (days === 1) return 'Confirmed yesterday'
  return `Confirmed ${days} days ago`
}

function freshnessLabel(value?: string) {
  if (!value) return { label: 'Availability unconfirmed', tone: 'warn' }
  const days = Math.floor((Date.now() - new Date(value).getTime()) / 86400000)
  if (days <= 0) return { label: 'Fresh today', tone: 'good' }
  if (days <= 3) return { label: `Fresh ${days}d ago`, tone: 'good' }
  if (days <= 7) return { label: `Checked ${days}d ago`, tone: 'ok' }
  return { label: `Stale ${days}d ago`, tone: 'warn' }
}

function inspectionScore(listing: ListingData, verified: boolean) {
  const proofCount = Object.values(listing.room_proof ?? {}).filter(Boolean).length
  const updatedDays = listing.availability_confirmed_at
    ? Math.floor((Date.now() - new Date(listing.availability_confirmed_at).getTime()) / 86400000)
    : listing.updatedAt ? Math.floor((Date.now() - new Date(listing.updatedAt).getTime()) / 86400000) : 99

  return Math.min(100,
    (verified ? 20 : 0) +
    (listing.total_move_in_cost ? 15 : 0) +
    (listing.photos?.length >= 5 ? 15 : 0) +
    ((listing.tour_photos?.length || listing.has_360_tour) ? 15 : 0) +
    (listing.lister_type === 'direct_owner' || listing.lister_type === 'landlord' ? 10 : 0) +
    (listing.nearest_gate ? 10 : 0) +
    Math.min(15, proofCount * 3) +
    (listing.proof_verified ? 10 : 0) +
    (updatedDays <= 14 ? 10 : 0)
  )
}

function proofTone(rank?: ProofRank) {
  const score = rank?.score ?? 0
  if (score >= 85) return { border: 'border-emerald-400/50', text: 'text-emerald-300' }
  if (score >= 70) return { border: 'border-indigo-400/45', text: 'text-indigo-300' }
  if (score >= 50) return { border: 'border-amber-400/45', text: 'text-amber-300' }
  return { border: 'border-red-400/45', text: 'text-red-300' }
}

function handlePhotoMove(e: React.MouseEvent<HTMLDivElement>) {
  const rect = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`)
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
  const totalMoveInCost = listing.total_move_in_cost ?? listing.price_per_year
  const fallbackScore = inspectionScore(listing, verified)
  const proofRank = listing.proof_rank ?? {
    score: fallbackScore,
    tier: fallbackScore >= 85 ? 'High Trust' : fallbackScore >= 70 ? 'Strong' : fallbackScore >= 50 ? 'Needs Review' : 'Risky',
    reasons: [],
    warnings: [],
  } satisfies ProofRank
  const proof = proofTone(proofRank)
  const hasTour = Boolean(listing.tour_photos?.length || listing.tour_url || listing.has_360_tour)
  const trust = listing.landlord_id?.trust_summary ?? listing.trust_summary
  const freshness = freshnessLabel(listing.availability_confirmed_at)
  const [saved, setSaved] = useState(initialSaved)
  const [saving, setSaving] = useState(false)

  async function toggleSave(e: React.MouseEvent) {
    e.preventDefault()
    if (!user) return
    if (saving) return
    setSaving(true)
    try {
      const { saved: nowSaved } = await api.saved.toggle(listing._id)
      setSaved(nowSaved)
    } catch {}
    finally { setSaving(false) }
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
    <Link
      href={`/listings/${listing._id}`}
      className="group block h-full min-w-0 overflow-hidden rounded-md border shadow-sm backdrop-blur-xl transition-[transform,filter] duration-300 hover:-translate-y-1.5 hover:brightness-[1.06] hover:saturate-[1.08]"
      style={{
        borderColor: 'var(--loupe-mount-border)',
        background: 'var(--loupe-mount-bg)',
        boxShadow: 'var(--loupe-mount-shadow)',
      }}
    >
      <div
        onMouseMove={handlePhotoMove}
        className="group/photo relative h-48 bg-gradient-to-br from-zinc-700 to-zinc-800 sm:h-44"
      >
        {listing.photos?.[0] && (
          <Image
            src={listing.photos[0]}
            alt={listing.title}
            fill
            sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        )}
        {/* Loupe glass-shine — light catching the slide as you inspect it */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 opacity-0 mix-blend-overlay transition-opacity duration-200 group-hover/photo:opacity-100"
          style={{
            background: 'radial-gradient(130px circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.35), transparent 62%)',
          }}
        />

        <StampBadge
          score={proofRank.score}
          tier={proofRank.tier}
          text={proof.text}
          border={proof.border}
          className="absolute left-2 top-2 z-20"
        />

        {user?.role === 'student' && (
          <motion.button
            onClick={toggleSave}
            disabled={saving}
            aria-label={saved ? 'Unsave listing' : 'Save listing'}
            whileTap={{ scale: 0.85 }}
            whileHover={{ scale: 1.1 }}
            className="absolute right-2 top-2 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/90 backdrop-blur-sm transition-colors hover:bg-zinc-800"
          >
            <motion.span
              animate={{ scale: saved ? [1, 1.35, 1] : 1 }}
              transition={{ duration: 0.3 }}
            >
              <Bookmark
                className={`h-3.5 w-3.5 transition-colors ${saved ? 'fill-[#c9a15a] text-[#c9a15a]' : 'text-zinc-400'}`}
              />
            </motion.span>
          </motion.button>
        )}
        <div className="absolute bottom-2 left-2 right-2 z-20 flex flex-wrap gap-2">
          {hasTour && (
            <div
              className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider backdrop-blur-sm"
              style={{ background: 'var(--loupe-label-bg)', borderColor: 'var(--loupe-mount-border)', color: 'var(--loupe-ink)' }}
            >
              <Camera className="h-3 w-3 text-indigo-400" />
              3D Tour
            </div>
          )}
          {(listing.agency_fee ?? 0) === 0 && (
            <div
              className="rounded-full border border-emerald-400/40 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300 backdrop-blur-sm"
              style={{ background: 'var(--loupe-label-bg)' }}
            >
              No agency fee
            </div>
          )}
          {listing.visited_by_spacia && (
            <div
              className="rounded-full border border-emerald-400/40 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300 backdrop-blur-sm"
              style={{ background: 'var(--loupe-label-bg)' }}
            >
              Visited by Spacia
            </div>
          )}
          {listing.is_demo && (
            <div
              className="rounded-full border border-amber-400/40 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-300 backdrop-blur-sm"
              style={{ background: 'var(--loupe-label-bg)' }}
            >
              Pilot demo
            </div>
          )}
        </div>
      </div>

      <div className="p-4" style={{ background: 'var(--loupe-label-bg)' }}>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <span className="min-w-0 font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--loupe-ink-secondary)' }}>
            {TYPE_LABELS[listing.property_type] ?? listing.property_type}
          </span>
          <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2">
            {listing.lister_type && (
              <span className="text-xs font-medium text-emerald-400">{LISTER_LABELS[listing.lister_type] ?? listing.lister_type}</span>
            )}
            {verified && (
              <span className="flex items-center gap-1 text-xs font-medium text-green-400">
                <Shield className="h-3 w-3" />
                Verified
              </span>
            )}
            {listing.suspicious && (
              <span className="text-xs font-medium text-red-300">Needs review</span>
            )}
          </div>
        </div>
        <p className="mb-1 line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-5" style={{ color: 'var(--loupe-ink)' }}>
          {listing.title}
        </p>
        <p className="font-mono text-sm font-semibold tabular-nums" style={{ color: 'var(--loupe-ink)' }}>
          NGN {formatPrice(listing.price_per_year)} <span className="text-xs font-normal" style={{ color: 'var(--loupe-ink-secondary)' }}>/ year</span>
        </p>
        <p className="mb-2 font-mono text-xs tabular-nums text-emerald-400">
          NGN {formatPrice(totalMoveInCost)} total move-in
        </p>
        <div className="mb-3 grid grid-cols-2 gap-2 text-[11px]">
          <span className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1 font-medium ${
            freshness.tone === 'good'
              ? 'border-emerald-500/25 bg-emerald-500/5 text-emerald-300'
              : freshness.tone === 'ok'
              ? 'border-indigo-500/25 bg-indigo-500/5 text-indigo-300'
              : 'border-amber-500/25 bg-amber-500/5 text-amber-300'
          }`}>
            <Clock className="h-3 w-3" />
            {freshness.label}
          </span>
          <span className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1 font-medium ${
            (trust?.unresolved_reports ?? 0) === 0
              ? 'border-emerald-500/25 bg-emerald-500/5 text-emerald-300'
              : 'border-red-500/25 bg-red-500/5 text-red-300'
          }`}>
            <AlertTriangle className="h-3 w-3" />
            {(trust?.unresolved_reports ?? 0) === 0 ? '0 open reports' : `${trust?.unresolved_reports} open reports`}
          </span>
        </div>
        {trust && (
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px]" style={{ color: 'var(--loupe-ink-secondary)' }}>
            <span className="inline-flex items-center gap-1">
              <Star className="h-3 w-3 text-amber-400" />
              {trust.rating ? `${trust.rating}/5` : 'No ratings yet'}
            </span>
            <span>{trust.confirmed_viewings} confirmed viewing{trust.confirmed_viewings === 1 ? '' : 's'}</span>
            <span>{trust.trust_score}% lister trust</span>
          </div>
        )}
        {(proofRank.reasons[0] || proofRank.warnings[0]) && (
          <p
            className="mb-3 rounded-md border px-3 py-2 text-[11px] leading-4"
            style={{ borderColor: 'var(--loupe-mount-border)', background: 'var(--loupe-bg)', color: 'var(--loupe-ink-secondary)' }}
          >
            {proofRank.reasons[0] ?? proofRank.warnings[0]}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs" style={{ color: 'var(--loupe-ink-secondary)' }}>
          <span className="flex min-w-0 items-center gap-1">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{areaFromAddress(listing.address)}</span>
          </span>
          <span className="flex items-center gap-1 font-mono tabular-nums">
            <Clock className="h-3 w-3" />
            {listing.distance_minutes} min walk
          </span>
        </div>
        {(listing.nearest_gate || listing.transport_cost) && (
          <p className="mt-2 font-mono text-xs leading-5 tabular-nums text-indigo-300">
            {listing.nearest_gate ? `${listing.nearest_gate}` : 'Campus route'}
            {listing.transport_cost ? ` - NGN ${formatPrice(listing.transport_cost)} transport` : ''}
          </p>
        )}
        <p className="mt-2 text-[11px] leading-4" style={{ color: 'var(--loupe-ink-tertiary)' }}>
          {formatConfirmedAt(listing.availability_confirmed_at)} - {formatUpdatedAt(listing.updatedAt)}
        </p>
      </div>
    </Link>
    </motion.div>
  )
}
