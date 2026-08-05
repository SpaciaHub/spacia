'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CalendarDays,
  Eye,
  Home,
  KeyRound,
  Landmark,
  MessageSquare,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import DashboardShell from '@/components/dashboard/DashboardShell'
import LightGauge from '@/components/dashboard/LightGauge'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'

type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'suspended'

interface ListingItem {
  _id: string
  title: string
  property_type: string
  price_per_year: number
  total_move_in_cost?: number
  status: string
  views: number
  inquiries: number
  availability_confirmed_at?: string
  proof_verified?: boolean
  has_360_tour?: boolean
}

interface ViewingItem {
  _id: string
  status: 'pending' | 'confirmed' | 'declined' | 'cancelled'
  requested_date: string
  listing_id?: {
    _id: string
    title: string
    address?: string
  }
  can_review?: boolean
}

interface ReservationItem {
  _id: string
  status: 'pending' | 'held' | 'released' | 'refunded' | 'cancelled'
  deposit_amount: number
  listing_id?: {
    _id: string
    title: string
    address?: string
  }
}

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

function money(value = 0) {
  return `NGN ${value.toLocaleString('en-NG')}`
}

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

function daysSince(value?: string) {
  if (!value) return 99
  return Math.floor((Date.now() - new Date(value).getTime()) / 86400000)
}

function freshnessLabel(value?: string) {
  const days = daysSince(value)
  if (days <= 0) return 'Confirmed today'
  if (days === 1) return 'Confirmed yesterday'
  if (days < 10) return `Confirmed ${days} days ago`
  if (days < 14) return `${14 - days} days before stale`
  return 'Needs confirmation'
}

function formatDate(value?: string) {
  if (!value) return 'No date'
  return new Intl.DateTimeFormat('en-NG', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

function PayNowButton({ listingId }: { listingId: string }) {
  const [loading, setLoading] = useState(false)

  async function handlePay() {
    setLoading(true)
    try {
      const { authorization_url } = await api.payments.initialize(listingId)
      window.location.href = authorization_url
    } catch {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handlePay}
      disabled={loading}
      className="inline-flex items-center justify-center rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition-colors hover:bg-amber-300 disabled:opacity-60"
    >
      {loading ? 'Loading...' : 'Pay listing fee'}
    </button>
  )
}

function ActionRow({
  href,
  icon: Icon,
  title,
  body,
  tone = 'zinc',
}: {
  href: string
  icon: React.ElementType
  title: string
  body: string
  tone?: 'zinc' | 'amber' | 'emerald' | 'indigo'
}) {
  const tones = {
    zinc: 'bg-[var(--loupe-bg)] text-[var(--loupe-ink-secondary)]',
    amber: 'bg-amber-500/10 text-amber-300',
    emerald: 'bg-emerald-500/10 text-emerald-300',
    indigo: 'bg-indigo-500/10 text-indigo-300',
  }

  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-md border p-4 backdrop-blur-xl transition-colors hover:brightness-110"
      style={{ borderColor: 'var(--loupe-mount-border)', background: 'var(--loupe-mount-bg)' }}
    >
      <span className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-md', tones[tone])}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold" style={{ color: 'var(--loupe-ink)' }}>{title}</span>
        <span className="mt-0.5 block text-xs leading-5" style={{ color: 'var(--loupe-ink-secondary)' }}>{body}</span>
      </span>
      <ArrowRight className="h-4 w-4 shrink-0 text-zinc-600 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
    </Link>
  )
}

function StatusPill({ status }: { status: string }) {
  return (
    <span className={cx('inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1', STATUS_STYLES[status] || 'bg-zinc-800 text-zinc-400 ring-zinc-700')}>
      {status}
    </span>
  )
}

function DashboardContent() {
  const { user } = useAuth()
  const [listings, setListings] = useState<ListingItem[]>([])
  const [viewings, setViewings] = useState<ViewingItem[]>([])
  const [savedCount, setSavedCount] = useState(0)
  const [conversationCount, setConversationCount] = useState(0)
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>('unverified')
  const [reservations, setReservations] = useState<ReservationItem[]>([])
  const [loading, setLoading] = useState(true)

  const isStudent = user?.role === 'student'
  const firstName = user?.full_name?.trim().split(' ')[0] || 'there'

  useEffect(() => {
    if (!user) return
    const currentUser = user

    async function load() {
      setLoading(true)
      try {
        const [conversationsData, viewingsData] = await Promise.all([
          api.messages.getAll() as Promise<unknown[]>,
          api.viewings.getAll() as Promise<ViewingItem[]>,
        ])
        setConversationCount(conversationsData.length)
        setViewings(viewingsData)

        if (currentUser.role === 'student') {
          const [savedData, reservationData] = await Promise.all([
            api.saved.getIds(),
            api.reservations.mine() as Promise<ReservationItem[]>,
          ])
          setSavedCount(savedData.ids.length)
          setReservations(reservationData)
        } else {
          const [listingData, verificationData, reservationData] = await Promise.all([
            api.listings.getMine() as Promise<ListingItem[]>,
            api.verification.getStatus() as Promise<{ verification_status: VerificationStatus }>,
            api.reservations.received() as Promise<ReservationItem[]>,
          ])
          setListings(listingData)
          setVerificationStatus(verificationData.verification_status)
          setReservations(reservationData)
        }
      } catch {
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [user])

  const insight = useMemo(() => {
    const activeListings = listings.filter((listing) => listing.status === 'active')
    const pendingListings = listings.filter((listing) => listing.status === 'pending')
    const staleListings = listings.filter((listing) => listing.status === 'expired' || daysSince(listing.availability_confirmed_at) >= 10)
    const proofVerified = listings.filter((listing) => listing.proof_verified)
    const tourReady = listings.filter((listing) => listing.has_360_tour)
    const heldReservations = reservations.filter((reservation) => reservation.status === 'held')
    const pendingViewings = viewings.filter((viewing) => viewing.status === 'pending')
    const confirmedViewings = viewings.filter((viewing) => viewing.status === 'confirmed')
    const totalViews = listings.reduce((sum, listing) => sum + (listing.views || 0), 0)
    const totalInquiries = listings.reduce((sum, listing) => sum + (listing.inquiries || 0), 0)
    const trustScore = listings.length
      ? Math.round(
          (verificationStatus === 'verified' ? 30 : verificationStatus === 'pending' ? 16 : 4) +
          (proofVerified.length / listings.length) * 28 +
          (activeListings.length / listings.length) * 18 +
          ((listings.length - staleListings.length) / listings.length) * 16 +
          (tourReady.length / listings.length) * 8,
        )
      : verificationStatus === 'verified' ? 55 : 20

    return {
      activeListings,
      pendingListings,
      staleListings,
      proofVerified,
      tourReady,
      heldReservations,
      pendingViewings,
      confirmedViewings,
      totalViews,
      totalInquiries,
      trustScore: Math.min(100, trustScore),
    }
  }, [listings, reservations, verificationStatus, viewings])

  const upcomingViewings = viewings
    .filter((viewing) => viewing.status === 'pending' || viewing.status === 'confirmed')
    .slice(0, 4)
  const recentListings = listings.slice(0, 5)

  if (!user) return null

  return (
    <DashboardShell
      title={isStudent ? `Find smarter, ${firstName}` : `Control room, ${firstName}`}
      description={
        isStudent
          ? 'Track saved rooms, inspections, secured deposits, and messages from one clean workspace.'
          : 'Manage listing health, verification, viewings, inquiries, and payout readiness from one operational dashboard.'
      }
      actions={
        isStudent ? (
          <>
            <Link href="/listings" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500">
              <Search className="h-4 w-4" />
              Find rooms
            </Link>
            <Link href="/dashboard/saved" className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white">
              <Bookmark className="h-4 w-4" />
              Saved
            </Link>
          </>
        ) : (
          <>
            <Link href="/dashboard/listings/new" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500">
              <Plus className="h-4 w-4" />
              New listing
            </Link>
            <Link href="/dashboard/listings" className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white">
              <Home className="h-4 w-4" />
              Manage
            </Link>
          </>
        )
      }
    >
      {isStudent ? (
        <div className="space-y-6">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <LightGauge label="Saved rooms" value={savedCount} max={20} detail="Shortlist ready for comparison" icon={Bookmark} tone="indigo" />
            <LightGauge label="Viewings" value={viewings.length} max={20} detail={`${insight.confirmedViewings.length} confirmed inspections`} icon={CalendarDays} tone="blue" />
            <LightGauge label="Messages" value={conversationCount} max={30} detail="Conversations with listers" icon={MessageSquare} tone="emerald" />
            <LightGauge label="Secured" value={insight.heldReservations.length} max={10} detail="Deposits currently holding a space" icon={KeyRound} tone="amber" />
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.4fr_0.9fr]">
            <section className="rounded-md border backdrop-blur-xl" style={{ borderColor: 'var(--loupe-mount-border)', background: 'var(--loupe-mount-bg)' }}>
              <div className="flex items-center justify-between gap-3 border-b px-5 py-4" style={{ borderColor: 'var(--loupe-mount-border)' }}>
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--loupe-ink-secondary)' }}>Roll 01</p>
                  <h2 className="text-base font-semibold" style={{ color: 'var(--loupe-ink)' }}>Inspection queue</h2>
                  <p className="mt-1 text-xs" style={{ color: 'var(--loupe-ink-secondary)' }}>Rooms you are actively checking.</p>
                </div>
                <Link href="/dashboard/viewings" className="text-xs font-semibold text-indigo-300 hover:text-indigo-200">View all</Link>
              </div>

              {loading ? (
                <div className="space-y-3 p-5">
                  {[1, 2, 3].map((item) => <div key={item} className="loupe-mount-loading h-16 rounded-md" style={{ background: 'var(--loupe-bg)' }} />)}
                </div>
              ) : upcomingViewings.length === 0 ? (
                <div className="p-8 text-center">
                  <CalendarDays className="mx-auto h-10 w-10" style={{ color: 'var(--loupe-ink-tertiary)' }} />
                  <p className="mt-3 text-sm font-medium" style={{ color: 'var(--loupe-ink)' }}>No viewings booked yet</p>
                  <p className="mt-1 text-sm" style={{ color: 'var(--loupe-ink-secondary)' }}>Find a room you like, then book a safe inspection.</p>
                  <Link href="/listings" className="mt-5 inline-flex items-center gap-2 rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">
                    Browse rooms
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: 'var(--loupe-mount-border)' }}>
                  {upcomingViewings.map((viewing) => (
                    <div key={viewing._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold" style={{ color: 'var(--loupe-ink)' }}>{viewing.listing_id?.title || 'Viewing request'}</p>
                        <p className="mt-1 text-xs" style={{ color: 'var(--loupe-ink-secondary)' }}>{formatDate(viewing.requested_date)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={cx('rounded-full px-2 py-1 text-[11px] font-semibold', viewing.status === 'confirmed' ? 'bg-emerald-500/10 text-emerald-300' : 'bg-amber-500/10 text-amber-300')}>
                          {viewing.status}
                        </span>
                        {viewing.can_review && viewing.listing_id?._id && (
                          <Link href={`/listings/${viewing.listing_id._id}?review=1`} className="rounded-lg border border-indigo-500/30 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/10">
                            Review
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <aside className="space-y-3">
              <ActionRow href="/listings?direct_owner_only=true" icon={Home} title="No-agent rooms" body="Skip agency fees where direct-owner listings exist." tone="emerald" />
              <ActionRow href="/dashboard/saved" icon={Bookmark} title="Compare shortlist" body="Use saved rooms as your decision board." tone="indigo" />
              <ActionRow href="/dashboard/secured" icon={KeyRound} title="Secured spaces" body="Confirm move-in or request refund from one place." tone="amber" />
              <ActionRow href="/messages" icon={MessageSquare} title="Reply to listers" body="Keep negotiations inside Spacia for safety." />
            </aside>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {verificationStatus !== 'verified' && !loading && (
            <Link
              href="/dashboard/verify"
              className={cx(
                'flex flex-col gap-3 rounded-xl border p-4 transition-colors hover:border-zinc-600 sm:flex-row sm:items-center',
                verificationStatus === 'suspended'
                  ? 'border-red-500/25 bg-red-500/10'
                  : verificationStatus === 'pending'
                  ? 'border-indigo-500/25 bg-indigo-500/10'
                  : 'border-amber-500/25 bg-amber-500/10',
              )}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-950/50">
                {verificationStatus === 'suspended' ? <ShieldAlert className="h-5 w-5 text-red-300" /> : <ShieldCheck className="h-5 w-5 text-amber-300" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-white">
                  {verificationStatus === 'pending'
                    ? 'Verification under review'
                    : verificationStatus === 'suspended'
                    ? 'Verification needs resubmission'
                    : 'Get verified to rank higher'}
                </span>
                <span className="mt-1 block text-xs leading-5 text-zinc-400">
                  Verified listers get a trust badge, stronger ranking, and fewer suspicious-student drop-offs.
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-zinc-500" />
            </Link>
          )}

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <LightGauge label="Trust score" value={insight.trustScore} max={100} suffix="%" detail={`${insight.proofVerified.length}/${listings.length || 0} proof verified`} icon={ShieldCheck} tone="emerald" />
            <LightGauge label="Live listings" value={insight.activeListings.length} max={20} detail={`${insight.pendingListings.length} pending payment`} icon={Home} tone="indigo" />
            <LightGauge label="Demand" value={insight.totalInquiries} max={50} detail={`${insight.totalViews} listing views`} icon={TrendingUp} tone="blue" />
            <LightGauge label="Viewings" value={viewings.length} max={20} detail={`${insight.pendingViewings.length} pending requests`} icon={CalendarDays} tone="amber" />
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.35fr_0.9fr]">
            <section className="rounded-md border backdrop-blur-xl" style={{ borderColor: 'var(--loupe-mount-border)', background: 'var(--loupe-mount-bg)' }}>
              <div className="flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: 'var(--loupe-mount-border)' }}>
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--loupe-ink-secondary)' }}>Roll 02</p>
                  <h2 className="text-base font-semibold" style={{ color: 'var(--loupe-ink)' }}>Listing pipeline</h2>
                  <p className="mt-1 text-xs" style={{ color: 'var(--loupe-ink-secondary)' }}>What needs attention before students trust it.</p>
                </div>
                <Link href="/dashboard/listings" className="text-xs font-semibold text-indigo-300 hover:text-indigo-200">Open listing desk</Link>
              </div>

              {loading ? (
                <div className="space-y-3 p-5">
                  {[1, 2, 3].map((item) => <div key={item} className="loupe-mount-loading h-16 rounded-md" style={{ background: 'var(--loupe-bg)' }} />)}
                </div>
              ) : recentListings.length === 0 ? (
                <div className="p-8 text-center">
                  <Plus className="mx-auto h-10 w-10" style={{ color: 'var(--loupe-ink-tertiary)' }} />
                  <p className="mt-3 text-sm font-medium" style={{ color: 'var(--loupe-ink)' }}>No listings yet</p>
                  <p className="mt-1 text-sm" style={{ color: 'var(--loupe-ink-secondary)' }}>Start with one room near campus and make it proof-backed.</p>
                  <Link href="/dashboard/listings/new" className="mt-5 inline-flex items-center gap-2 rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500">
                    Create listing
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: 'var(--loupe-mount-border)' }}>
                  {recentListings.map((listing) => (
                    <div key={listing._id} className="grid gap-3 px-5 py-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusPill status={listing.status} />
                          {listing.proof_verified && <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">Proof verified</span>}
                          {listing.has_360_tour && <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-300">360 ready</span>}
                        </div>
                        <p className="mt-2 truncate text-sm font-semibold" style={{ color: 'var(--loupe-ink)' }}>{listing.title}</p>
                        <p className="mt-1 font-mono text-xs tabular-nums" style={{ color: 'var(--loupe-ink-secondary)' }}>
                          {TYPE_LABELS[listing.property_type] || listing.property_type} / {money(listing.price_per_year)}/yr / {freshnessLabel(listing.availability_confirmed_at)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--loupe-ink-secondary)' }}>
                        <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{listing.views || 0}</span>
                        <span className="inline-flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" />{listing.inquiries || 0}</span>
                        {listing.status === 'pending' ? <PayNowButton listingId={listing._id} /> : <Link href={`/listings/${listing._id}`} className="rounded-lg border border-zinc-800 px-3 py-1.5 font-semibold text-zinc-300 hover:text-white">View</Link>}
                        <Link href={`/dashboard/listings/${listing._id}/edit`} className="rounded-lg border border-indigo-500/25 px-3 py-1.5 font-semibold text-indigo-300 hover:bg-indigo-500/10">Edit</Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <aside className="space-y-3">
              {insight.staleListings.length > 0 && (
                <ActionRow href="/dashboard/listings" icon={AlertTriangle} title={`${insight.staleListings.length} stale listing${insight.staleListings.length === 1 ? '' : 's'}`} body="Confirm availability before students stop seeing them." tone="amber" />
              )}
              {insight.heldReservations.length > 0 && (
                <ActionRow href="/dashboard/secured" icon={KeyRound} title={`${insight.heldReservations.length} secured room${insight.heldReservations.length === 1 ? '' : 's'}`} body="Arrange move-in and release deposits properly." tone="indigo" />
              )}
              <ActionRow href="/dashboard/verify" icon={ShieldCheck} title="Trust checklist" body="Verification, proof, freshness, and 360 coverage." tone="emerald" />
              <ActionRow href="/dashboard/payout" icon={Landmark} title="Payout readiness" body="Add bank details before deposits need release." />
              <ActionRow href="/messages" icon={MessageSquare} title="Student replies" body={`${conversationCount} conversation${conversationCount === 1 ? '' : 's'} in your inbox.`} />
            </aside>
          </div>
        </div>
      )}
    </DashboardShell>
  )
}

export default function DashboardPage() {
  return (
    <RequireAuth>
      <DashboardContent />
    </RequireAuth>
  )
}
