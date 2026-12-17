'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import RequireAuth from '@/components/auth/RequireAuth'
import DashboardShell from '@/components/dashboard/DashboardShell'
import { HomeFigure, HomeList, HomeStrip, greeting, todayLabel, type HomeRow } from '@/components/dashboard/RooflineHome'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'

type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'suspended'

interface ListingItem {
  fee_paid?: boolean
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
  photos?: string[]
}

interface ViewingItem {
  _id: string
  status: 'pending' | 'confirmed' | 'declined' | 'cancelled'
  requested_date: string
  listing_id?: {
    _id: string
    title: string
    address?: string
    photos?: string[]
  }
  student_id?: {
    _id: string
    full_name?: string
  }
  can_review?: boolean
}

interface ReservationItem {
  _id: string
  status: 'pending' | 'processing' | 'held' | 'released' | 'refunding' | 'refunded' | 'cancelled'
  deposit_amount: number
  listing_id?: {
    _id: string
    title: string
    address?: string
  }
}

interface SavedListing {
  _id: string
  title: string
  price_per_year: number
  photos?: string[]
  address?: string
}

interface ConversationItem {
  _id: string
  listing_id?: { _id: string; title: string; photos?: string[] }
  student_id?: { _id: string; full_name?: string }
  landlord_id?: { _id: string; full_name?: string }
  messages?: Array<{ sender_id: string; content: string; created_at?: string }>
  last_message_at?: string
}

const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

function money(value = 0) {
  return `₦${Math.round(value).toLocaleString('en-NG')}`
}

function daysSince(value?: string) {
  if (!value) return 99
  return Math.floor((Date.now() - new Date(value).getTime()) / 86400000)
}

function formatDate(value?: string) {
  if (!value) return 'No date yet'
  return new Intl.DateTimeFormat('en-NG', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(value))
}

function formatWhen(value: string) {
  // "Thursday at 3:00 PM" this week, otherwise "Thu 18 Dec at 3:00 PM".
  const date = new Date(value)
  const days = (date.getTime() - Date.now()) / 86400000
  const time = new Intl.DateTimeFormat('en-NG', { hour: 'numeric', minute: '2-digit', hour12: true }).format(date)
  const day = days < 6
    ? new Intl.DateTimeFormat('en-NG', { weekday: 'long' }).format(date)
    : new Intl.DateTimeFormat('en-NG', { weekday: 'short', day: 'numeric', month: 'short' }).format(date)
  return `${day} at ${time}`
}

function ago(value?: string) {
  if (!value) return ''
  const mins = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60000))
  if (mins < 60) return `${mins || 1}m`
  if (mins < 60 * 24) return `${Math.round(mins / 60)}h`
  return new Intl.DateTimeFormat('en-NG', { weekday: 'short' }).format(new Date(value))
}

function areaOf(address?: string) {
  if (!address) return ''
  const parts = address.split(',').map((part) => part.trim()).filter(Boolean)
  return parts.length > 1 ? parts[parts.length - 2] : parts[0]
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
    <button type="button" onClick={handlePay} disabled={loading} className="db-row-act">
      {loading ? 'Opening…' : 'Pay fee →'}
    </button>
  )
}

function DashboardContent() {
  const { user } = useAuth()
  const [listings, setListings] = useState<ListingItem[]>([])
  const [viewings, setViewings] = useState<ViewingItem[]>([])
  const [savedCount, setSavedCount] = useState(0)
  const [savedListings, setSavedListings] = useState<SavedListing[]>([])
  const [conversations, setConversations] = useState<ConversationItem[]>([])
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>('unverified')
  const [reservations, setReservations] = useState<ReservationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [loadedAt, setLoadedAt] = useState(0)

  const isStudent = user?.role === 'student'

  useEffect(() => {
    if (!user) return
    const currentUser = user

    async function load() {
      setLoading(true)
      try {
        const [conversationsData, viewingsData] = await Promise.all([
          api.messages.getAll() as Promise<ConversationItem[]>,
          api.viewings.getAll() as Promise<ViewingItem[]>,
        ])
        setLoadedAt(Date.now())
        setConversations(conversationsData)
        setViewings(viewingsData)

        if (currentUser.role === 'student') {
          const [savedData, reservationData, savedList] = await Promise.all([
            api.saved.getIds(),
            api.reservations.mine() as Promise<ReservationItem[]>,
            // Saved rooms for the list (same call the Saved page uses). The count still comes from getIds.
            (api.saved.getAll() as Promise<{ listings: SavedListing[] }>).catch(() => ({ listings: [] as SavedListing[] })),
          ])
          setSavedCount(savedData.ids.length)
          setReservations(reservationData)
          setSavedListings(savedList.listings || [])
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
    const pendingListings = listings.filter((listing) => listing.status === 'pending' && !listing.fee_paid)
    const staleListings = listings.filter((listing) => listing.status === 'expired' || daysSince(listing.availability_confirmed_at) >= 10)
    const heldReservations = reservations.filter((reservation) => reservation.status === 'held')
    const pendingViewings = viewings.filter((viewing) => viewing.status === 'pending')
    const confirmedViewings = viewings.filter((viewing) => viewing.status === 'confirmed')
    const nextViewing = viewings
      .filter((viewing) => (viewing.status === 'confirmed' || viewing.status === 'pending') && new Date(viewing.requested_date).getTime() >= loadedAt)
      .sort((a, b) => new Date(a.requested_date).getTime() - new Date(b.requested_date).getTime())[0]

    return { activeListings, pendingListings, staleListings, heldReservations, pendingViewings, confirmedViewings, nextViewing }
  }, [listings, reservations, viewings, loadedAt])

  if (!user) return null

  const upcomingViewings = viewings.filter((viewing) => viewing.status === 'pending' || viewing.status === 'confirmed')
  const reviewable = viewings.filter((viewing) => viewing.can_review && viewing.listing_id?._id)

  const viewingRows: HomeRow[] = [...upcomingViewings, ...reviewable.filter((v) => !upcomingViewings.includes(v))].slice(0, 3).map((viewing) => {
    const listingId = viewing.listing_id?._id
    const canReview = viewing.can_review && listingId
    return {
      key: viewing._id,
      href: canReview ? `/listings/${listingId}?review=1` : '/dashboard/viewings',
      title: isStudent ? viewing.listing_id?.title || 'Viewing request' : viewing.student_id?.full_name || 'A student',
      sub: isStudent ? formatDate(viewing.requested_date) : `${formatDate(viewing.requested_date)} · ${viewing.listing_id?.title || 'Listing'}`,
      image: isStudent ? viewing.listing_id?.photos?.[0] : undefined,
      initial: isStudent ? undefined : (viewing.student_id?.full_name || 'S').charAt(0).toUpperCase(),
      tag: canReview ? 'Review' : viewing.status === 'confirmed' ? 'Confirmed' : isStudent ? 'Pending' : 'Reply',
      tone: canReview ? 'sig' : viewing.status === 'confirmed' ? 'ok' : isStudent ? 'wait' : 'sig',
    }
  })

  const messageRows: HomeRow[] = conversations.slice(0, 3).map((conversation) => {
    const other = isStudent ? conversation.landlord_id?.full_name : conversation.student_id?.full_name
    const last = conversation.messages?.[conversation.messages.length - 1]
    return {
      key: conversation._id,
      href: '/messages',
      title: other || conversation.listing_id?.title || 'Conversation',
      sub: last?.content || conversation.listing_id?.title || '',
      initial: (other || 'S').charAt(0).toUpperCase(),
      tag: ago(conversation.last_message_at || last?.created_at),
    }
  })

  const savedRows: HomeRow[] = savedListings.slice(0, 3).map((listing) => ({
    key: listing._id,
    href: `/listings/${listing._id}`,
    title: listing.title,
    sub: `${money(listing.price_per_year)} / year`,
    image: listing.photos?.[0],
    tag: areaOf(listing.address),
  }))

  const listingRows: HomeRow[] = listings.slice(0, 3).map((listing) => {
    const stale = listing.status === 'active' && daysSince(listing.availability_confirmed_at) >= 10
    return {
      key: listing._id,
      href: listing.status === 'pending' ? `/dashboard/listings/${listing._id}/edit` : `/listings/${listing._id}`,
      title: listing.title,
      sub: `${TYPE_LABELS[listing.property_type] || listing.property_type} · ${money(listing.price_per_year)} / year · ${listing.views || 0} views`,
      image: listing.photos?.[0],
      tag: stale ? 'Check' : listing.status === 'active' ? 'Live' : listing.status,
      tone: stale ? 'wait' : listing.status === 'active' ? 'ok' : listing.status === 'flagged' ? 'bad' : undefined,
      action: listing.status === 'pending' && !listing.fee_paid && verificationStatus === 'verified'
        ? <PayNowButton listingId={listing._id} /> : undefined,
    }
  })

  const next = insight.nextViewing
  const held = insight.heldReservations
  const heldTotal = held.reduce((sum, reservation) => sum + (reservation.deposit_amount || 0), 0)

  const studentSub = loading ? (
    ' '
  ) : next ? (
    <>
      Your next viewing is <b>{formatWhen(next.requested_date)}</b>
      {areaOf(next.listing_id?.address) ? ` in ${areaOf(next.listing_id?.address)}` : ''}.
    </>
  ) : (
    'No viewings booked yet. Find a room you like, then book a viewing.'
  )

  const listerSub = loading ? (
    ' '
  ) : insight.pendingViewings.length > 0 ? (
    <>
      <b>
        {insight.pendingViewings.length} viewing request{insight.pendingViewings.length === 1 ? '' : 's'}
      </b>{' '}
      waiting for your reply.
    </>
  ) : next ? (
    <>
      Your next viewing is <b>{formatWhen(next.requested_date)}</b>.
    </>
  ) : (
    'No viewing requests right now.'
  )

  return (
    <DashboardShell
      title={greeting(user.full_name)}
      eyebrow={todayLabel()}
      description={isStudent ? studentSub : listerSub}
      actions={
        isStudent ? (
          <Link href="/listings" className="db-btn">
            Find rooms
          </Link>
        ) : (
          <>
            <Link href="/dashboard/listings/new" className="db-btn">
              New listing
            </Link>
            <Link href="/dashboard/listings" className="db-btn-ghost">
              Manage
            </Link>
          </>
        )
      }
    >
      {isStudent ? (
        <>
          <div className="db-cols">
            <HomeList
              label="Viewings"
              count={viewings.length}
              link={{ href: '/dashboard/viewings', label: 'All' }}
              rows={viewingRows}
              loading={loading}
              empty={<>No viewings yet. <Link href="/listings">Browse rooms</Link></>}
            />
            <HomeList
              label="Saved"
              count={savedCount}
              link={{ href: '/dashboard/saved', label: 'Compare' }}
              rows={savedRows}
              loading={loading}
              empty={<>Nothing saved yet. Tap the bookmark on any room.</>}
            />
            <HomeList
              label="Messages"
              count={conversations.length}
              link={{ href: '/messages', label: 'Inbox' }}
              rows={messageRows}
              loading={loading}
              empty={<>No conversations yet.</>}
            />
          </div>

          {!loading &&
            (held.length > 0 ? (
              <HomeStrip href="/dashboard/secured" label="Secured spaces">
                <b>{money(heldTotal)} deposit held</b>
                {held.length === 1 && held[0].listing_id?.title ? ` for ${held[0].listing_id.title}` : ` for ${held.length} spaces`} until you confirm move-in.
              </HomeStrip>
            ) : (
              <HomeStrip href="/listings?direct_owner_only=true" label="No-agent rooms">
                Want to skip agency fees? <b>See rooms listed by owners.</b>
              </HomeStrip>
            ))}
        </>
      ) : (
        <>
          <div className="db-figs">
            <HomeFigure
              label="Viewing requests"
              value={loading ? '–' : viewings.length}
              note={insight.pendingViewings.length ? `${insight.pendingViewings.length} new` : undefined}
              tone="sig"
            />
            <HomeFigure
              label="Listings live"
              value={loading ? '–' : insight.activeListings.length}
              note={
                insight.staleListings.length
                  ? `${insight.staleListings.length} need${insight.staleListings.length === 1 ? 's' : ''} a fresh check`
                  : insight.pendingListings.length
                  ? `${insight.pendingListings.length} awaiting fee`
                  : undefined
              }
              tone="wait"
            />
            <HomeFigure label="Deposits held" value={loading ? '–' : money(heldTotal)} note={held.length ? `${held.length} space${held.length === 1 ? '' : 's'}` : undefined} />
            <HomeFigure
              label="Verification"
              value={loading ? '–' : verificationStatus === 'verified' ? 'Verified' : verificationStatus === 'pending' ? 'In review' : verificationStatus === 'suspended' ? 'Resubmit' : 'Not yet'}
              tone={verificationStatus === 'verified' ? 'ok' : undefined}
            />
          </div>

          <div className="db-cols">
            <HomeList
              label="Viewing requests"
              count={upcomingViewings.length}
              link={{ href: '/dashboard/viewings', label: 'All' }}
              rows={viewingRows}
              loading={loading}
              empty={<>No requests yet. Fresh, proof-backed listings get more.</>}
            />
            <HomeList
              label="Listings"
              count={listings.length}
              link={{ href: '/dashboard/listings', label: 'Manage' }}
              rows={listingRows}
              loading={loading}
              empty={<>No listings yet. <Link href="/dashboard/listings/new">Create your first</Link></>}
            />
            <HomeList
              label="Messages"
              count={conversations.length}
              link={{ href: '/messages', label: 'Inbox' }}
              rows={messageRows}
              loading={loading}
              empty={<>No student messages yet.</>}
            />
          </div>

          {!loading &&
            (verificationStatus !== 'verified' ? (
              <HomeStrip href="/dashboard/verify" label={verificationStatus === 'pending' ? 'See status' : 'Get verified'}>
                {verificationStatus === 'pending' ? (
                  <><b>Verification is under review.</b> We&rsquo;ll email you when it&rsquo;s done.</>
                ) : verificationStatus === 'suspended' ? (
                  <><b>Verification needs resubmitting.</b> Students see unverified listers last.</>
                ) : (
                  <><b>Get verified</b> to earn the trust badge and rank higher.</>
                )}
              </HomeStrip>
            ) : (
              <HomeStrip href="/dashboard/payout" label="Payout account">
                {held.length > 0 ? (
                  <><b>{money(heldTotal)} held</b> for {held.length} secured space{held.length === 1 ? '' : 's'}. It pays out after move-in.</>
                ) : (
                  <>Add your bank details so deposits can pay out after move-in.</>
                )}
              </HomeStrip>
            ))}
        </>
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
