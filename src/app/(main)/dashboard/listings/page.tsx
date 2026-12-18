'use client'

import { useTabData } from '@/lib/useTabData'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  Home,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Video,
} from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import DashboardShell from '@/components/dashboard/DashboardShell'
import { api } from '@/lib/api'

interface ListingItem {
  pilot_status?: 'requested' | 'approved' | 'declined'
  fee_paid?: boolean
  _id: string
  title: string
  property_type: string
  price_per_year: number
  total_move_in_cost?: number
  status: 'active' | 'pending' | 'rented' | 'expired' | 'flagged' | string
  views: number
  inquiries: number
  createdAt: string
  availability_confirmed_at?: string
  proof_verified?: boolean
  has_360_tour?: boolean
}

type ListingFilter = 'all' | 'attention' | 'active' | 'pending' | 'rented' | 'expired' | 'flagged'

const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/20',
  pending: 'bg-amber-500/10 text-amber-300 ring-amber-500/20',
  rented: 'bg-blue-500/10 text-blue-300 ring-blue-500/20',
  expired: 'bg-zinc-800 text-zinc-400 ring-zinc-700',
  flagged: 'bg-red-500/10 text-red-300 ring-red-500/20',
}

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

function money(value = 0) {
  return `NGN ${value.toLocaleString('en-NG')}`
}

function daysSince(value?: string) {
  if (!value) return 99
  return Math.floor((Date.now() - new Date(value).getTime()) / 86400000)
}

function formatConfirmedAt(value?: string) {
  const days = daysSince(value)
  if (days <= 0) return 'Confirmed today'
  if (days === 1) return 'Confirmed yesterday'
  if (days < 10) return `Confirmed ${days} days ago`
  if (days < 14) return `${14 - days} days before stale`
  return 'Needs confirmation'
}

function freshnessTone(listing: ListingItem) {
  if (listing.status === 'expired') return 'danger'
  const days = daysSince(listing.availability_confirmed_at)
  if (days >= 12) return 'danger'
  if (days >= 10) return 'warn'
  return 'good'
}

function needsAttention(listing: ListingItem) {
  if (listing.pilot_status === 'requested') return false
  return listing.status === 'pending' || listing.status === 'flagged' || listing.status === 'expired' || daysSince(listing.availability_confirmed_at) >= 10 || !listing.proof_verified
}

function StatusPill({ status }: { status: string }) {
  return (
    <span className={cx('inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ring-1', STATUS_STYLES[status] || 'bg-zinc-800 text-zinc-400 ring-zinc-700')}>
      {status}
    </span>
  )
}

function MetricTile({
  label,
  value,
  detail,
  icon: Icon,
  tone = 'indigo',
}: {
  label: string
  value: string | number
  detail: string
  icon: React.ElementType
  tone?: 'indigo' | 'emerald' | 'amber' | 'red'
}) {
  const tones = {
    indigo: 'bg-indigo-500/10 text-indigo-300',
    emerald: 'bg-emerald-500/10 text-emerald-300',
    amber: 'bg-amber-500/10 text-amber-300',
    red: 'bg-red-500/10 text-red-300',
  }

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium text-zinc-500">{label}</span>
        <span className={cx('flex h-8 w-8 items-center justify-center rounded-lg', tones[tone])}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-4 text-2xl font-bold text-white">{value}</p>
      <p className="mt-1 text-xs leading-5 text-zinc-500">{detail}</p>
    </div>
  )
}

function PayNowButton({ listingId }: { listingId: string }) {
  const [loading, setLoading] = useState(false)

  async function handlePay() {
    setLoading(true)
    try {
      const { authorization_url } = await api.payments.initialize(listingId)
      window.location.href = authorization_url
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not start payment.')
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handlePay}
      disabled={loading}
      className="inline-flex items-center justify-center rounded-lg bg-amber-400 px-3 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:opacity-60"
    >
      {loading ? 'Loading...' : 'Pay fee'}
    </button>
  )
}

function MyListingsContent() {
  const { data: listings = [], isLoading: loading, mutate } = useTabData<ListingItem[]>('listings')
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [filter, setFilter] = useState<ListingFilter>('all')
  const [query, setQuery] = useState('')


  async function confirmAvailability(id: string) {
    setConfirmingId(id)
    try {
      const updated = await api.listings.confirmAvailability(id) as ListingItem
      await mutate((prev = []) => prev.map((listing) => listing._id === id ? updated : listing), { revalidate: false })
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not confirm availability.')
    } finally {
      setConfirmingId(null)
    }
  }

  const summary = useMemo(() => {
    const active = listings.filter((listing) => listing.status === 'active')
    const attention = listings.filter(needsAttention)
    const stale = listings.filter((listing) => listing.status === 'expired' || daysSince(listing.availability_confirmed_at) >= 10)
    const proofReady = listings.filter((listing) => listing.proof_verified)
    const totalViews = listings.reduce((sum, listing) => sum + (listing.views || 0), 0)
    const totalInquiries = listings.reduce((sum, listing) => sum + (listing.inquiries || 0), 0)
    return { active, attention, stale, proofReady, totalViews, totalInquiries }
  }, [listings])

  const filteredListings = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return listings
      .filter((listing) => {
        if (filter === 'attention' && !needsAttention(listing)) return false
        if (filter !== 'all' && filter !== 'attention' && listing.status !== filter) return false
        if (!normalizedQuery) return true
        return `${listing.title} ${listing.property_type}`.toLowerCase().includes(normalizedQuery)
      })
      .sort((a, b) => {
        const aAttention = needsAttention(a) ? 1 : 0
        const bAttention = needsAttention(b) ? 1 : 0
        return bAttention - aAttention || daysSince(b.availability_confirmed_at) - daysSince(a.availability_confirmed_at)
      })
  }, [filter, listings, query])

  const tabs: Array<{ value: ListingFilter; label: string; count: number }> = [
    { value: 'all', label: 'All', count: listings.length },
    { value: 'attention', label: 'Attention', count: summary.attention.length },
    { value: 'active', label: 'Live', count: listings.filter((listing) => listing.status === 'active').length },
    { value: 'pending', label: 'Pending', count: listings.filter((listing) => listing.status === 'pending').length },
    { value: 'rented', label: 'Rented', count: listings.filter((listing) => listing.status === 'rented').length },
    { value: 'flagged', label: 'Flagged', count: listings.filter((listing) => listing.status === 'flagged').length },
  ]

  return (
    <DashboardShell
      title="Listing desk"
      description="A denser control room for every space you publish: freshness, proof status, demand, payment state, and student-facing visibility."
      actions={
        <Link
          href="/dashboard/listings/new"
          className="inline-flex whitespace-nowrap items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          New listing
        </Link>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <MetricTile label="Live listings" value={summary.active.length} detail={`${listings.length} total spaces`} icon={Home} tone="indigo" />
          <MetricTile label="Needs action" value={summary.attention.length} detail={`${summary.stale.length} freshness issues`} icon={AlertTriangle} tone={summary.attention.length ? 'amber' : 'emerald'} />
          <MetricTile label="Proof verified" value={`${summary.proofReady.length}/${listings.length || 0}`} detail="Higher trust and ranking" icon={ShieldCheck} tone="emerald" />
          <MetricTile label="Demand" value={summary.totalInquiries} detail={`${summary.totalViews} total views`} icon={MessageSquare} tone="indigo" />
        </div>

        {!loading && summary.attention.length > 0 && (
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Attention queue</p>
                  <p className="mt-1 text-xs leading-5 text-amber-100/80">
                    {summary.attention.length} listing{summary.attention.length === 1 ? '' : 's'} need payment, proof, or availability confirmation before students can fully trust them.
                  </p>
                </div>
              </div>
              {summary.stale[0] && (
                <button
                  onClick={() => confirmAvailability(summary.stale[0]._id)}
                  disabled={Boolean(confirmingId)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm oldest stale
                </button>
              )}
            </div>
          </div>
        )}

        <section className="rounded-xl border border-zinc-800 bg-zinc-900">
          <div className="border-b border-zinc-800 p-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex min-w-0 flex-wrap gap-2">
                {tabs.map((tab) => (
                  <button
                    key={tab.value}
                    onClick={() => setFilter(tab.value)}
                    className={cx(
                      'inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition-colors',
                      filter === tab.value
                        ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-200'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-500 hover:border-zinc-700 hover:text-white',
                    )}
                  >
                    {tab.label}
                    <span className="rounded-full bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">{tab.count}</span>
                  </button>
                ))}
              </div>

              <label className="relative block min-w-0 xl:w-80">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-600" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search listings"
                  className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-950 pl-9 pr-3 text-sm text-white outline-none transition-colors placeholder:text-zinc-600 focus:border-indigo-500/50"
                />
              </label>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-4">
              {[1, 2, 3, 4].map((item) => <div key={item} className="h-24 animate-pulse rounded-xl bg-zinc-800" />)}
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="px-4 py-20 text-center">
              <Plus className="mx-auto h-10 w-10 text-zinc-700" />
              <p className="mt-3 text-sm font-medium text-white">{listings.length === 0 ? 'No listings yet' : 'No listings match this view'}</p>
              <p className="mt-1 text-sm text-zinc-500">
                {listings.length === 0 ? 'Create your first proof-backed space.' : 'Try another status tab or search term.'}
              </p>
              {listings.length === 0 && (
                <Link href="/dashboard/listings/new" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">
                  Create listing
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          ) : (
            <div className="divide-y divide-zinc-800">
              {filteredListings.map((listing) => {
                const freshness = freshnessTone(listing)
                return (
                  <article key={listing._id} className="grid gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill status={listing.status} />
                        <span className={cx(
                          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                          freshness === 'good'
                            ? 'bg-emerald-500/10 text-emerald-300'
                            : freshness === 'warn'
                            ? 'bg-amber-500/10 text-amber-300'
                            : 'bg-red-500/10 text-red-300',
                        )}>
                          <Clock className="h-3 w-3" />
                          {formatConfirmedAt(listing.availability_confirmed_at)}
                        </span>
                        {listing.pilot_status && <span className="text-xs text-indigo-300">
                          {listing.pilot_status === 'requested' ? 'Awaiting pilot approval' : listing.pilot_status === 'approved' ? 'Fee waived' : 'Pilot declined'}
                        </span>}
                        {listing.proof_verified ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                            <ShieldCheck className="h-3 w-3" />
                            Proof verified
                          </span>
                        ) : (
                          <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold text-zinc-500">Proof pending</span>
                        )}
                        {listing.has_360_tour && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-300">
                            <Video className="h-3 w-3" />
                            360 tour
                          </span>
                        )}
                      </div>

                      <h2 className="mt-3 truncate text-sm font-semibold text-white">{listing.title}</h2>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500">
                        <span>{TYPE_LABELS[listing.property_type] || listing.property_type}</span>
                        <span>{money(listing.price_per_year)}/yr</span>
                        {listing.total_move_in_cost ? <span>{money(listing.total_move_in_cost)} move-in</span> : null}
                        <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{listing.views || 0} views</span>
                        <span className="inline-flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" />{listing.inquiries || 0} inquiries</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-end">
                      {listing.status !== 'flagged' && listing.status !== 'pending' && <button
                        onClick={() => confirmAvailability(listing._id)}
                        disabled={confirmingId === listing._id}
                        className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/25 px-3 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/10 disabled:opacity-50 sm:col-span-1"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {confirmingId === listing._id ? 'Confirming...' : 'Confirm'}
                      </button>}
                      {listing.pilot_status === 'requested' || listing.status === 'flagged' ? null : listing.status === 'pending' && listing.pilot_status === 'approved' ? (
                        <button onClick={() => confirmAvailability(listing._id)} className="text-sm text-emerald-300">Confirm</button>
                      ) : listing.status === 'pending' && listing.fee_paid ? (
                        <span className="self-center text-xs text-emerald-300">Fee paid</span>
                      ) : listing.status === 'pending' ? (
                        <PayNowButton listingId={listing._id} />
                      ) : listing.status !== 'active' ? null : (
                        <Link href={`/listings/${listing._id}`} className="inline-flex items-center justify-center rounded-xl border border-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white">
                          View
                        </Link>
                      )}
                      <Link href={`/dashboard/listings/${listing._id}/edit`} className="inline-flex items-center justify-center gap-1 rounded-xl border border-indigo-500/25 px-3 py-2 text-xs font-semibold text-indigo-300 transition-colors hover:bg-indigo-500/10">
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  )
}

export default function MyListingsPage() {
  return (
    <RequireAuth role="landlord">
      <MyListingsContent />
    </RequireAuth>
  )
}
