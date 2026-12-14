'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import RequireAuth from '@/components/auth/RequireAuth'
import AdminFrame, { AdminListHead, AdminSkeleton } from '@/components/admin/AdminFrame'
import { API_BASE_URL } from '@/lib/api'

type CheckStatus = 'pass' | 'warn' | 'fail'

interface ReadinessCheck {
  key: string
  label: string
  status: CheckStatus
  value: number
  target: number
  suffix?: string
  detail: string
}

interface LaunchReadiness {
  score: number
  status: 'ready' | 'almost_ready' | 'not_ready'
  generated_at: string
  launch_mode: 'controlled_pilot'
  public_launch_target: {
    active_listings: number
    verified_listers: number
    tour_coverage: number
    payment_tested: boolean
  }
  metrics: {
    total_listings: number
    active_listings: number
    pending_listings: number
    flagged_listings: number
    stale_listings: number
    listings_with_photos: number
    listings_with_tours: number
    proof_verified_listings: number
    photo_coverage: number
    tour_coverage: number
    proof_coverage: number
    total_listers: number
    active_listers: number
    verified_listers: number
    verified_lister_rate: number
    pending_verifications: number
    open_reports: number
    serious_open_reports: number
    conversations: number
    viewings: number
    pending_viewings: number
    successful_payments: number
    failed_payments: number
    payment_configured: boolean
    payment_mode: 'live' | 'test' | 'missing'
  }
  checks: ReadinessCheck[]
  latest_listings: Array<{
    _id: string
    title: string
    status: string
    nearest_university: string
    nearest_gate?: string
    availability_confirmed_at?: string
    proof_verified: boolean
    photos?: string[]
    tour_url?: string
    has_360_tour?: boolean
    createdAt: string
  }>
}

async function adminRequest(path: string) {
  const token = localStorage.getItem('token')
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error('Request failed')
  return res.json()
}

const statusCopy = {
  ready: {
    label: 'Ready for a controlled pilot',
    body: 'The basics are healthy enough to invite a small group around one school. Keep the launch tight while supply and KYC coverage grow.',
    tone: 'ok',
  },
  almost_ready: {
    label: 'Almost ready',
    body: 'A few items need attention before inviting students. Fix the warnings, then launch with a small school group.',
    tone: 'wait',
  },
  not_ready: {
    label: 'Not ready yet',
    body: 'There are launch blockers. Tighten supply, trust, media or payments before inviting real students.',
    tone: 'bad',
  },
} as const

const MARK: Record<CheckStatus, { label: string; tone: 'ok' | 'wait' | 'bad' }> = {
  pass: { label: 'Pass', tone: 'ok' },
  warn: { label: 'Warn', tone: 'wait' },
  fail: { label: 'Fail', tone: 'bad' },
}

const ORDER: Record<CheckStatus, number> = { fail: 0, warn: 1, pass: 2 }

function Fig({ label, value, tone }: { label: string; value: React.ReactNode; tone?: 'ok' | 'wait' | 'bad' }) {
  return (
    <div>
      <div className="db-fig-l">{label}</div>
      <div className={`db-fig-v ${tone || ''}`}>{value}</div>
    </div>
  )
}

function Target({ label, value, target, suffix = '' }: { label: string; value: number; target: number; suffix?: string }) {
  const pct = target > 0 ? Math.min(100, Math.round((value / target) * 100)) : 100
  return (
    <div className="db-row" style={{ display: 'block' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
        <span className="db-row-s" style={{ marginTop: 0 }}>{label}</span>
        <span className="db-row-t" style={{ fontSize: 14 }}>
          {value}{suffix} <span style={{ color: 'var(--sp-ink-muted)' }}>/ {target}{suffix}</span>
        </span>
      </div>
      <div className={`ad-bar ${pct >= 100 ? 'ok' : ''}`}><i style={{ width: `${pct}%` }} /></div>
    </div>
  )
}

function LaunchContent() {
  const [data, setData] = useState<LaunchReadiness | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    adminRequest('/admin/launch-readiness')
      .then(setData)
      .catch(() => setError('Could not load launch readiness. Check the API and your admin session.'))
      .finally(() => setLoading(false))
  }, [])

  const blockers = useMemo(() => data?.checks.filter((check) => check.status !== 'pass') ?? [], [data])
  const checks = useMemo(() => [...(data?.checks ?? [])].sort((a, b) => ORDER[a.status] - ORDER[b.status]), [data])

  if (loading || error || !data) {
    return (
      <AdminFrame title="Launch readiness" description={loading ? 'Checking supply, trust, media and payments…' : undefined}>
        {loading ? <AdminSkeleton rows={5} /> : <p className="ad-error">{error || 'No launch data available.'}</p>}
      </AdminFrame>
    )
  }

  const copy = statusCopy[data.status]
  const m = data.metrics
  const t = data.public_launch_target

  return (
    <AdminFrame
      title="Launch readiness"
      description={
        blockers.length === 0
          ? 'Controlled pilot around one school. Nothing is blocking launch right now.'
          : <>Controlled pilot around one school. <b>{blockers.length} item{blockers.length === 1 ? '' : 's'}</b> to fix first.</>
      }
    >
      <div className="ad-score">
        <div className="ad-score-v">{data.score}<small>%</small></div>
        <div className="ad-score-l">
          <b className={copy.tone}>{copy.label}</b>
          <span>{copy.body}</span>
        </div>
      </div>

      <div className="db-figs">
        <Fig label="Active listings" value={m.active_listings} />
        <Fig label="Active listers" value={m.active_listers} />
        <Fig label="Verified listers" value={m.verified_listers} tone={m.verified_listers > 0 ? 'ok' : undefined} />
        <Fig label="Open reports" value={m.open_reports} tone={m.open_reports > 0 ? 'bad' : undefined} />
        <Fig label="Pending viewings" value={m.pending_viewings} tone={m.pending_viewings > 0 ? 'wait' : undefined} />
        <Fig label="Photo coverage" value={`${m.photo_coverage}%`} />
        <Fig label="3D / 360 coverage" value={`${m.tour_coverage}%`} />
        <Fig
          label="Payments"
          value={<span style={{ textTransform: 'capitalize' }}>{m.payment_configured ? m.payment_mode : 'Not set'}</span>}
          tone={m.payment_configured ? (m.payment_mode === 'live' ? 'ok' : 'wait') : 'bad'}
        />
      </div>

      <div className="ad-split">
        <section>
          <AdminListHead label={`Checks · ${data.checks.length}`} right={<span>Target</span>} />
          {checks.map((check) => (
            <div key={check.key} className="ad-row" style={{ alignItems: 'flex-start' }}>
              <span className={`ad-mark ${MARK[check.status].tone}`} style={{ paddingTop: 3 }}>{MARK[check.status].label}</span>
              <div className="ad-row-main">
                <div className="ad-row-t"><b style={{ whiteSpace: 'normal' }}>{check.label}</b></div>
                <span className="ad-row-s wrap">{check.detail}</span>
              </div>
              <div className="ad-check-v">
                <b>{check.value}{check.suffix ?? ''}</b>
                <span>of {check.target}{check.suffix ?? ''}</span>
              </div>
            </div>
          ))}
        </section>

        <aside className="ad-stack">
          <section>
            <AdminListHead label="Public launch targets" />
            <Target label="Active listings" value={m.active_listings} target={t.active_listings} />
            <Target label="Verified listers" value={m.verified_listers} target={t.verified_listers} />
            <Target label="3D / 360 coverage" value={m.tour_coverage} target={t.tour_coverage} suffix="%" />
            <div className="db-row">
              <span className="db-row-main"><span className="db-row-s" style={{ marginTop: 0 }}>Payment mode</span></span>
              <span className={`db-tag ${m.payment_mode === 'live' ? 'ok' : m.payment_mode === 'test' ? 'wait' : 'bad'}`}>{m.payment_mode}</span>
            </div>
          </section>

          <section>
            <AdminListHead label="Latest listings" right={<Link href="/admin/listings">All listings</Link>} />
            {data.latest_listings.length === 0 ? (
              <p className="db-empty">No listings yet.</p>
            ) : data.latest_listings.map((listing) => (
              <Link key={listing._id} href={`/listings/${listing._id}`} className="db-row">
                {listing.photos?.[0] ? (
                  <span className="db-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={listing.photos[0]} alt="" loading="lazy" />
                  </span>
                ) : null}
                <span className="db-row-main">
                  <span className="db-row-t">{listing.title}</span>
                  <span className="db-row-s">{listing.nearest_university}{listing.nearest_gate ? ` · ${listing.nearest_gate}` : ''}</span>
                </span>
                <span className={`db-tag ${listing.status === 'active' ? 'ok' : listing.status === 'pending' ? 'wait' : listing.status === 'flagged' ? 'bad' : ''}`}>{listing.status}</span>
              </Link>
            ))}
          </section>
        </aside>
      </div>
    </AdminFrame>
  )
}

export default function AdminLaunchPage() {
  return (
    <RequireAuth role="admin">
      <LaunchContent />
    </RequireAuth>
  )
}
