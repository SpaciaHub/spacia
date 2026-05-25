'use client'

import Link from 'next/link'
import type { ElementType } from 'react'
import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Flag,
  Gauge,
  Home,
  Image as ImageIcon,
  Loader2,
  ShieldCheck,
  Users,
  Video,
  XCircle,
} from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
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
    label: 'Ready for controlled pilot',
    body: 'The basics are healthy enough to invite a small group around one school. Keep the launch tight while you grow supply and KYC coverage.',
    color: 'text-emerald-300',
  },
  almost_ready: {
    label: 'Almost ready',
    body: 'A few items need attention before inviting students. Fix the warnings, then launch with a small school group.',
    color: 'text-amber-300',
  },
  not_ready: {
    label: 'Not ready yet',
    body: 'There are launch blockers. Tighten supply, trust, media quality, or payments before inviting real students.',
    color: 'text-red-300',
  },
}

function CheckIcon({ status }: { status: CheckStatus }) {
  if (status === 'pass') return <CheckCircle2 className="h-5 w-5 text-emerald-400" />
  if (status === 'warn') return <AlertTriangle className="h-5 w-5 text-amber-400" />
  return <XCircle className="h-5 w-5 text-red-400" />
}

function MetricCard({ label, value, icon: Icon, tone = 'indigo', suffix = '' }: {
  label: string
  value: number
  icon: ElementType
  tone?: 'indigo' | 'emerald' | 'amber' | 'red'
  suffix?: string
}) {
  const toneClass = {
    indigo: 'bg-indigo-500/15 text-indigo-300',
    emerald: 'bg-emerald-500/15 text-emerald-300',
    amber: 'bg-amber-500/15 text-amber-300',
    red: 'bg-red-500/15 text-red-300',
  }[tone]

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${toneClass}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-2xl font-bold text-white">{value}{suffix}</p>
      <p className="mt-1 text-sm text-zinc-500">{label}</p>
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
      .catch(() => setError('Could not load launch readiness. Check the API and admin session.'))
      .finally(() => setLoading(false))
  }, [])

  const blockers = useMemo(() => data?.checks.filter((check) => check.status !== 'pass') ?? [], [data])

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 px-6 py-10">
        <div className="mx-auto flex max-w-6xl items-center gap-3 text-zinc-400">
          <Loader2 className="h-5 w-5 animate-spin" />
          Checking launch readiness...
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-zinc-950 px-6 py-10">
        <div className="mx-auto max-w-6xl rounded-2xl border border-red-500/30 bg-red-500/10 p-6 text-red-200">
          {error || 'No launch data available.'}
        </div>
      </div>
    )
  }

  const copy = statusCopy[data.status]

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <Link href="/admin" className="mb-6 flex w-fit items-center gap-1 text-sm text-zinc-400 transition-colors hover:text-white">
          <ArrowLeft className="h-4 w-4" />
          Admin dashboard
        </Link>

        <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_340px]">
          <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-300">
                  <Gauge className="h-6 w-6" />
                </div>
                <h1 className="text-2xl font-bold text-white">Pilot launch readiness</h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
                  A quick operational view of whether Spacia can handle a controlled first launch with real students, real landlords, and real trust issues.
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950 px-5 py-4 text-left sm:text-right">
                <p className="text-sm text-zinc-500">Readiness score</p>
                <p className="text-4xl font-bold text-white">{data.score}%</p>
                <p className={`mt-1 text-sm font-medium ${copy.color}`}>{copy.label}</p>
              </div>
            </div>
            <p className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 text-sm leading-6 text-zinc-300">
              {copy.body}
            </p>
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5 sm:p-6">
            <h2 className="font-semibold text-white">Fix first</h2>
            <p className="mt-1 text-sm text-zinc-500">{blockers.length} item{blockers.length === 1 ? '' : 's'} need attention</p>
            <div className="mt-4 space-y-3">
              {blockers.length === 0 ? (
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                  No launch blockers right now.
                </div>
              ) : blockers.slice(0, 4).map((check) => (
                <div key={check.key} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3">
                  <div className="flex items-center gap-2">
                    <CheckIcon status={check.status} />
                    <p className="text-sm font-medium text-white">{check.label}</p>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-zinc-500">{check.detail}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <MetricCard label="Active listings" value={data.metrics.active_listings} icon={Home} tone="indigo" />
          <MetricCard label="Active listers" value={data.metrics.active_listers} icon={Users} tone="indigo" />
          <MetricCard label="Verified listers" value={data.metrics.verified_listers} icon={ShieldCheck} tone="emerald" />
          <MetricCard label="Open reports" value={data.metrics.open_reports} icon={Flag} tone={data.metrics.open_reports ? 'red' : 'emerald'} />
          <MetricCard label="Pending viewings" value={data.metrics.pending_viewings} icon={Clock} tone={data.metrics.pending_viewings ? 'amber' : 'indigo'} />
          <MetricCard label="Photo coverage" value={data.metrics.photo_coverage} icon={ImageIcon} tone="indigo" suffix="%" />
          <MetricCard label="3D/360 coverage" value={data.metrics.tour_coverage} icon={Video} tone="indigo" suffix="%" />
          <MetricCard label={`${data.metrics.payment_mode} payments`} value={data.metrics.payment_configured ? 1 : 0} icon={CreditCard} tone={data.metrics.payment_configured ? 'emerald' : 'red'} />
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-white">Readiness checks</h2>
                <p className="mt-1 text-sm text-zinc-500">Targets for the first controlled university launch.</p>
              </div>
            </div>
            <div className="space-y-3">
              {data.checks.map((check) => (
                <div key={check.key} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <CheckIcon status={check.status} />
                      <div>
                        <p className="font-medium text-white">{check.label}</p>
                        <p className="mt-1 text-sm leading-5 text-zinc-500">{check.detail}</p>
                      </div>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-lg font-bold text-white">{check.value}{check.suffix ?? ''}</p>
                      <p className="text-xs text-zinc-500">Target {check.target}{check.suffix ?? ''}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <aside className="space-y-4">
            <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5">
              <h2 className="font-semibold text-white">Public launch targets</h2>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500">Active listings</span>
                  <span className="font-medium text-white">{data.metrics.active_listings}/{data.public_launch_target.active_listings}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500">Verified listers</span>
                  <span className="font-medium text-white">{data.metrics.verified_listers}/{data.public_launch_target.verified_listers}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500">3D/360 coverage</span>
                  <span className="font-medium text-white">{data.metrics.tour_coverage}%/{data.public_launch_target.tour_coverage}%</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-zinc-500">Payment mode</span>
                  <span className="font-medium capitalize text-white">{data.metrics.payment_mode}</span>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5">
              <h2 className="font-semibold text-white">Quick actions</h2>
              <div className="mt-4 space-y-2">
                {[
                  ['Review listings', '/admin/listings'],
                  ['Verify listers', '/admin/verifications'],
                  ['Handle reports', '/admin/reports'],
                  ['Manage users', '/admin/users'],
                ].map(([label, href]) => (
                  <Link key={href} href={href} className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm font-medium text-zinc-300 transition-colors hover:border-indigo-500/50 hover:text-white">
                    {label}
                    <ArrowRight className="h-4 w-4 text-zinc-500" />
                  </Link>
                ))}
              </div>
            </section>

            <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5">
              <h2 className="font-semibold text-white">Latest listings</h2>
              <div className="mt-4 space-y-3">
                {data.latest_listings.length === 0 ? (
                  <p className="text-sm text-zinc-500">No listings yet.</p>
                ) : data.latest_listings.map((listing) => (
                  <Link key={listing._id} href={`/listings/${listing._id}`} className="block rounded-2xl border border-zinc-800 bg-zinc-950 p-3 transition-colors hover:border-zinc-600">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-sm font-medium text-white">{listing.title}</p>
                      <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300">{listing.status}</span>
                    </div>
                    <p className="mt-1 text-xs text-zinc-500">
                      {listing.nearest_university}{listing.nearest_gate ? ` · ${listing.nearest_gate}` : ''}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  )
}

export default function AdminLaunchPage() {
  return (
    <RequireAuth role="admin">
      <LaunchContent />
    </RequireAuth>
  )
}
