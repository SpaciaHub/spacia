'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { useSWRConfig } from 'swr'
import { motion } from 'framer-motion'
import { ArrowUpRight, Bookmark } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import type { ListingData } from '@/components/listings/ListingCard'
import { TONE_COLOR, TYPE_LABELS, areaFromAddress, freshnessShort, naira, proofRankOf, proofTone } from './listing-utils'

const EASE = [0.22, 1, 0.36, 1] as const

// A listing in the homepage's language: a big photo, a mono index line, the price and the full move-in cost on a receipt line.
export default function SfListingCard({ listing, index, initialSaved = false }: { listing: ListingData; index: number; initialSaved?: boolean }) {
  const { user } = useAuth()
  const { mutate } = useSWRConfig()
  const [changed, setChanged] = useState<boolean>()
  const saved = changed ?? initialSaved
  const [saving, setSaving] = useState(false)

  const verified = listing.landlord_id?.verification_status === 'verified'
  const rank = proofRankOf(listing, verified)
  const rankTone = proofTone(rank.score)
  const total = listing.total_move_in_cost ?? listing.price_per_year
  const fresh = freshnessShort(listing.availability_confirmed_at)
  const hasTour = Boolean(listing.tour_photos?.length || listing.tour_url || listing.has_360_tour)
  const trust = listing.landlord_id?.trust_summary ?? listing.trust_summary
  const openReports = trust?.unresolved_reports ?? 0
  const area = areaFromAddress(listing.address)
  const [cover, second] = listing.photos ?? []

  async function toggleSave(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!user || saving) return
    setSaving(true)
    try {
      const { saved: now } = await api.saved.toggle(listing._id)
      setChanged(now)
      void mutate('savedIds', (data?: { ids: string[] }) => {
        if (!data) return
        const ids = new Set(data.ids)
        if (now) ids.add(listing._id)
        else ids.delete(listing._id)
        return { ids: [...ids] }
      })
      void mutate('saved', (data?: { listings: ListingData[] }) => {
        if (!data) return
        const others = data.listings.filter(room => room._id !== listing._id)
        const listings = now ? [listing, ...others] : others
        return { listings, total: listings.length }
      })
    } catch {}
    finally {
      setSaving(false)
    }
  }

  return (
    <motion.article
      variants={{ hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } }}
      className="min-w-0"
    >
      <Link href={`/listings/${listing._id}`} className="group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--mo-signal)]">
        <div className="photo-grain relative aspect-[4/3] overflow-hidden rounded-[18px] bg-[var(--ls-photo)]">
          {cover ? (
            <>
              <Image
                src={cover}
                alt={listing.title}
                fill
                sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw"
                className="object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
              />
              {second && (
                <Image
                  src={second}
                  alt=""
                  fill
                  sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw"
                  className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted">No photos yet</div>
          )}

          <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-[#121211]/85 px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.12em] text-[#f1efe8]">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: rankTone === 'ok' ? '#f1efe8' : TONE_COLOR[rankTone] }} aria-hidden="true" />
            ProofRank {rank.score}
          </div>

          {user?.role === 'student' && (
            <motion.button
              type="button"
              onClick={toggleSave}
              disabled={saving}
              whileTap={{ scale: 0.85 }}
              aria-label={saved ? 'Remove from saved' : 'Save listing'}
              aria-pressed={saved}
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#121211]/85 text-[#f1efe8] transition-colors hover:bg-[#121211]"
            >
              <Bookmark className={`h-4 w-4 ${saved ? 'fill-[var(--mo-signal)] text-[var(--mo-signal)]' : ''}`} />
            </motion.button>
          )}

          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap gap-1.5">
            {hasTour && <Tag strong>360° tour</Tag>}
            {(listing.agency_fee ?? 0) === 0 && <Tag>No agency fee</Tag>}
            {listing.visited_by_spacia && <Tag>Visited by Spacia</Tag>}
            {listing.is_demo && <Tag>Pilot demo</Tag>}
          </div>
        </div>

        <div className="pt-4">
          <div className="flex items-center justify-between gap-3 font-label text-[11px] uppercase tracking-[0.1em] text-ink-muted">
            <p className="min-w-0 truncate">
              <span className="text-[var(--mo-signal)]">{String(index + 1).padStart(2, '0')}</span>
              {' · '}
              {TYPE_LABELS[listing.property_type] ?? listing.property_type} · {area}
            </p>
            <ArrowUpRight className="h-4 w-4 shrink-0 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--mo-signal)]" aria-hidden="true" />
          </div>

          <h3 className="mt-2 line-clamp-2 text-[1.3rem] font-semibold leading-[1.15] tracking-[-0.025em] text-ink decoration-[var(--mo-signal)] decoration-2 underline-offset-4 group-hover:underline">
            {listing.title}
          </h3>

          <p className="mt-3 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold tracking-[-0.03em] tabular-nums text-ink">{naira(listing.price_per_year)}</span>
            <span className="text-sm text-ink-muted">/ year</span>
          </p>
          <div className="mt-1.5 flex items-baseline gap-2 font-label text-[11px] uppercase tracking-[0.06em] text-ink-muted">
            <span className="shrink-0">Total move-in</span>
            <span className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted border-current opacity-50" aria-hidden="true" />
            <span className="shrink-0 tabular-nums text-ink">{naira(total)}</span>
          </div>

          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-label text-[11px] uppercase tracking-[0.06em] text-ink-muted">
            <li className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: TONE_COLOR[fresh.tone] }} aria-hidden="true" />
              {fresh.label}
            </li>
            <li>{listing.distance_minutes} min to {listing.nearest_gate || listing.nearest_university}</li>
            {verified && <li style={{ color: 'var(--ls-good)' }}>Verified</li>}
            {openReports > 0 && <li style={{ color: 'var(--ls-bad)' }}>{openReports} open report{openReports === 1 ? '' : 's'}</li>}
            {listing.suspicious && <li style={{ color: 'var(--ls-bad)' }}>Needs review</li>}
          </ul>
        </div>
      </Link>
    </motion.article>
  )
}

function Tag({ children, strong = false }: { children: React.ReactNode; strong?: boolean }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.1em] ${
        strong ? 'bg-[var(--mo-signal)] text-[var(--mo-on-signal)]' : 'bg-[#f1efe8]/90 text-[#121211]'
      }`}
    >
      {children}
    </span>
  )
}

export function SfCardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="ls-skeleton aspect-[4/3] rounded-[18px]" />
      <div className="ls-skeleton mt-4 h-3 w-1/2 rounded" />
      <div className="ls-skeleton mt-3 h-5 w-4/5 rounded" />
      <div className="ls-skeleton mt-3 h-6 w-2/5 rounded" />
      <div className="ls-skeleton mt-2 h-3 w-full rounded" />
    </div>
  )
}
