'use client'

import { use, useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'
import type { ListingData } from '@/components/listings/ListingCard'
import SfListingCard from '@/components/listings/sf/SfListingCard'
import RooflinePage, { RpSection } from '@/components/roofline/RooflinePage'
import { HomeFigure } from '@/components/dashboard/RooflineHome'

interface TrustSummary {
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

interface ListerProfile {
  _id: string
  full_name: string
  business_name?: string
  avatar_url?: string
  role: 'landlord' | 'agent'
  verification_status: string
  universities?: string[]
  createdAt?: string
  trust_summary?: TrustSummary
  verification_levels?: Array<{ key: string; label: string; passed: boolean }>
}

interface ListerResponse {
  lister: ListerProfile
  listings: ListingData[]
}

function formatJoined(value?: string) {
  if (!value) return 'New on Spacia'
  return `On Spacia since ${new Date(value).toLocaleDateString('en-NG', { month: 'short', year: 'numeric' })}`
}

export default function ListerProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [profile, setProfile] = useState<ListerResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.listers.getOne(id)
      .then((data) => setProfile(data as ListerResponse))
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load lister profile'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <RooflinePage back={{ href: '/listings', label: 'Rooms' }} eyebrow="Lister" title={<span className="opacity-40">Loading…</span>}>
        {[1, 2, 3].map((n) => <div key={n} className="db-skel" aria-hidden="true" />)}
      </RooflinePage>
    )
  }

  if (error || !profile) {
    return (
      <RooflinePage
        back={{ href: '/listings', label: 'Rooms' }}
        eyebrow="Lister"
        title="Lister not found."
        description={error || 'This profile may have been removed.'}
        actions={<Link href="/listings" className="db-btn">Browse rooms</Link>}
      />
    )
  }

  const { lister, listings } = profile
  const trust = lister.trust_summary
  const verified = lister.verification_status === 'verified'
  const openReports = trust?.unresolved_reports ?? 0
  const levels = lister.verification_levels ?? []
  const passed = levels.filter((l) => l.passed).length

  return (
    <RooflinePage
      wide
      back={{ href: '/listings', label: 'Rooms' }}
      eyebrow={<>{lister.role === 'agent' ? 'Agent' : 'Landlord'} <span>· {verified ? 'Verified by Spacia' : 'Verification pending'}</span></>}
      title={lister.business_name || lister.full_name}
      description={
        <>
          {lister.business_name ? <>{lister.full_name}. </> : null}
          {formatJoined(lister.createdAt)}
          {lister.universities?.length ? <>. Lists near <b>{lister.universities.join(', ')}</b>.</> : '.'}
        </>
      }
    >
      <div className="db-figs rp-figs">
        <HomeFigure label="Trust score" value={`${trust?.trust_score ?? 20}%`} tone={verified ? 'ok' : undefined} />
        <HomeFigure label="Rating" value={trust?.rating ? `${trust.rating}/5` : '—'} note={trust?.total_reviews ? `${trust.total_reviews} reviews` : 'No reviews yet'} />
        <HomeFigure label="Viewings held" value={trust?.confirmed_viewings ?? 0} />
        <HomeFigure label="Live rooms" value={trust?.active_listings ?? listings.length} />
        <HomeFigure label="Open reports" value={openReports} note={`${trust?.resolved_reports ?? 0} resolved`} tone={openReports === 0 ? 'ok' : 'wait'} />
      </div>
      <p className="mt-5 text-[13px] text-ink-muted">Trust score is based on verification, ratings, reports, live rooms and confirmed viewings.</p>

      {levels.length > 0 && (
        <RpSection label="What Spacia has checked" count={undefined} link={<span className="rp-muted">{passed} of {levels.length}</span>} className="mt-14">
          <ul className="rp-checks">
            {levels.map((level) => (
              <li key={level.key} className={`rp-check ${level.passed ? 'on' : 'off'}`}>
                <i aria-hidden="true">{level.passed ? '✓' : ''}</i>
                {level.label}
                <span className={`db-tag ${level.passed ? 'ok' : ''}`}>{level.passed ? 'Checked' : 'Not yet'}</span>
              </li>
            ))}
          </ul>
        </RpSection>
      )}

      <RpSection label="Live rooms" count={listings.length} className="mt-14">
        {listings.length === 0 ? (
          <p className="db-empty">No live rooms from this lister right now.</p>
        ) : (
          <div className="rp-grid">
            {listings.map((listing, i) => <SfListingCard key={listing._id} listing={listing} index={i} />)}
          </div>
        )}
      </RpSection>
    </RooflinePage>
  )
}
