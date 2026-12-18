'use client'

import { useMemo, useState } from 'react'
import useSWR from 'swr'
import { useAuth } from '@/context/AuthContext'
import { useTabData } from '@/lib/useTabData'
import { api } from '@/lib/api'

// Data for the trial dashboard layouts (Split view, Map room). It reads the same tab data as the
// roofline overview, so nothing new is stored. One extra read fills in walking minutes and prices for
// viewed rooms the student hasn't saved: the public listings search, which, unlike opening a
// listing, doesn't count as a view.

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'suspended'

export interface Place {
  _id: string
  title: string
  address?: string
  photos?: string[]
  price_per_year?: number
  total_move_in_cost?: number
  distance_minutes?: number
  nearest_gate?: string
  nearest_university?: string
  has_360_tour?: boolean
  video_url?: string
  property_type?: string
  status?: string
  views?: number
  inquiries?: number
  fee_paid?: boolean
  availability_confirmed_at?: string
  landlord_id?: { _id?: string; full_name?: string } | string | null
}

export interface ViewingItem {
  _id: string
  status: 'pending' | 'confirmed' | 'declined' | 'cancelled'
  requested_date: string
  listing_id?: { _id: string; title: string; address?: string; photos?: string[] }
  student_id?: { _id: string; full_name?: string }
  can_review?: boolean
}

export interface ReservationItem {
  _id: string
  status: 'pending' | 'processing' | 'held' | 'released' | 'refunding' | 'refunded' | 'cancelled'
  deposit_amount: number
  listing_id?: { _id: string; title: string; address?: string; photos?: string[]; price_per_year?: number }
}

export interface ConversationItem {
  _id: string
  listing_id?: { _id: string; title: string; photos?: string[]; price_per_year?: number; address?: string }
  student_id?: { _id: string; full_name?: string }
  landlord_id?: { _id: string; full_name?: string }
  messages?: Array<{ sender_id: string; content: string; created_at?: string }>
  last_message_at?: string
}

export type PlaceKind = 'secured' | 'viewing' | 'saved' | 'live' | 'check' | 'pending' | 'other'

export interface PlacePin {
  place: Place
  kind: PlaceKind
  viewing?: ViewingItem
  requests: number
}

export const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

export function money(value = 0) {
  return `₦${Math.round(value).toLocaleString('en-NG')}`
}

export function daysSince(value?: string) {
  if (!value) return 99
  return Math.floor((Date.now() - new Date(value).getTime()) / 86400000)
}

export function areaOf(address?: string) {
  if (!address) return ''
  const parts = address.split(',').map((part) => part.trim()).filter(Boolean)
  return parts.length > 1 ? parts[parts.length - 2] : parts[0]
}

const LAGOS = 'Africa/Lagos'

export function dayParts(value: string) {
  const date = new Date(value)
  return {
    day: new Intl.DateTimeFormat('en-GB', { day: 'numeric', timeZone: LAGOS }).format(date),
    weekday: new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: LAGOS }).format(date),
    time: new Intl.DateTimeFormat('en-NG', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: LAGOS }).format(date),
  }
}

export function formatWhen(value: string, now: number) {
  // "Friday at 11:00 AM" within the week, otherwise "Fri 18 Dec at 11:00 AM".
  const date = new Date(value)
  const days = (date.getTime() - now) / 86400000
  const time = new Intl.DateTimeFormat('en-NG', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: LAGOS }).format(date)
  const day = days < 6
    ? new Intl.DateTimeFormat('en-NG', { weekday: 'long', timeZone: LAGOS }).format(date)
    : new Intl.DateTimeFormat('en-NG', { weekday: 'short', day: 'numeric', month: 'short', timeZone: LAGOS }).format(date)
  return `${day} at ${time}`
}

export function ago(value?: string) {
  if (!value) return ''
  const mins = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60000))
  if (mins < 60) return `${mins || 1}m`
  if (mins < 60 * 24) return `${Math.round(mins / 60)}h`
  return new Intl.DateTimeFormat('en-NG', { weekday: 'short' }).format(new Date(value))
}

export function isStale(place: Place) {
  return place.status === 'expired' || (place.status === 'active' && daysSince(place.availability_confirmed_at) >= 10)
}

const NO_LISTINGS: Place[] = []
const NO_VIEWINGS: ViewingItem[] = []
const NO_RESERVATIONS: ReservationItem[] = []
const NO_CONVERSATIONS: ConversationItem[] = []

export function useOverview() {
  const { user } = useAuth()
  const isStudent = user?.role === 'student'
  const { data: listings = NO_LISTINGS, isLoading: loadingListings } = useTabData<Place[]>(user && !isStudent ? 'listings' : null)
  const { data: viewings = NO_VIEWINGS, isLoading: loadingViewings } = useTabData<ViewingItem[]>(user ? 'viewings' : null)
  const { data: savedData, isLoading: loadingSaved } = useTabData<{ listings: Place[] }>(user && isStudent ? 'saved' : null)
  const { data: conversations = NO_CONVERSATIONS, isLoading: loadingMessages } = useTabData<ConversationItem[]>(user ? 'messages' : null)
  const { data: verification, isLoading: loadingVerification } = useTabData<{ verification_status: VerificationStatus }>(user && !isStudent ? 'verification' : null)
  const { data: reservations = NO_RESERVATIONS, isLoading: loadingReservations } = useTabData<ReservationItem[]>(
    user ? (isStudent ? 'studentReservations' : 'receivedReservations') : null
  )
  const [now] = useState(() => Date.now())
  const saved = savedData?.listings ?? NO_LISTINGS

  const upcoming = useMemo(
    () =>
      viewings
        .filter((v) => (v.status === 'confirmed' || v.status === 'pending') && new Date(v.requested_date).getTime() >= now - 2 * 3600000)
        .sort((a, b) => new Date(a.requested_date).getTime() - new Date(b.requested_date).getTime()),
    [viewings, now]
  )
  const held = useMemo(() => reservations.filter((r) => r.status === 'held'), [reservations])
  const heldTotal = held.reduce((sum, r) => sum + (r.deposit_amount || 0), 0)

  // Everything we already know about each listing, best source last so it wins.
  const known = useMemo(() => {
    const map = new Map<string, Place>()
    const add = (p?: Partial<Place> & { _id?: string; title?: string }) => {
      if (!p?._id) return
      map.set(p._id, { ...(map.get(p._id) || { _id: p._id, title: p.title || 'Listing' }), ...p } as Place)
    }
    viewings.forEach((v) => add(v.listing_id))
    conversations.forEach((c) => add(c.listing_id))
    reservations.forEach((r) => add(r.listing_id))
    saved.forEach((p) => add(p))
    listings.forEach((p) => add(p))
    return map
  }, [viewings, conversations, reservations, saved, listings])

  const missing = isStudent
    ? [...new Set([...upcoming.map((v) => v.listing_id?._id), ...held.map((r) => r.listing_id?._id)])].filter(
        (id): id is string => Boolean(id && known.get(id)?.distance_minutes === undefined)
      )
    : []
  const { data: nearby } = useSWR<{ listings: Place[] }>(missing.length ? ['try-nearby', missing.join(',')] : null, () =>
    api.listings.getAll({ sort: 'closest', limit: '50' }) as Promise<{ listings: Place[] }>
  )

  const places = useMemo(() => {
    const map = new Map(known)
    nearby?.listings?.forEach((p) => {
      const mine = map.get(p._id)
      if (mine) map.set(p._id, { ...p, ...mine })
    })
    return map
  }, [known, nearby])

  // One pin per place, in its furthest stage.
  const pins = useMemo<PlacePin[]>(() => {
    const out = new Map<string, PlacePin>()
    const pendingFor = (id: string) => viewings.filter((v) => v.status === 'pending' && v.listing_id?._id === id).length
    if (isStudent) {
      saved.forEach((p) => out.set(p._id, { place: places.get(p._id) || p, kind: 'saved', requests: 0 }))
      ;[...upcoming].reverse().forEach((v) => {
        const id = v.listing_id?._id
        if (id) out.set(id, { place: places.get(id) || (v.listing_id as Place), kind: 'viewing', viewing: v, requests: 0 })
      })
      held.forEach((r) => {
        const id = r.listing_id?._id
        if (!id) return
        const viewing = upcoming.find((v) => v.listing_id?._id === id)
        out.set(id, { place: places.get(id) || (r.listing_id as Place), kind: 'secured', viewing, requests: 0 })
      })
    } else {
      listings.forEach((p) => {
        const kind: PlaceKind = isStale(p) ? 'check' : p.status === 'active' ? 'live' : p.status === 'pending' ? 'pending' : 'other'
        const viewing = upcoming.find((v) => v.listing_id?._id === p._id)
        out.set(p._id, { place: places.get(p._id) || p, kind, viewing, requests: pendingFor(p._id) })
      })
    }
    return [...out.values()].sort((a, b) => (a.place.distance_minutes ?? 999) - (b.place.distance_minutes ?? 999))
  }, [isStudent, saved, upcoming, held, listings, places, viewings])

  return {
    user,
    isStudent,
    now,
    loading: {
      listings: loadingListings,
      viewings: loadingViewings,
      saved: loadingSaved,
      messages: loadingMessages,
      verification: loadingVerification,
      reservations: loadingReservations,
    },
    viewings,
    upcoming,
    pending: upcoming.filter((v) => v.status === 'pending'),
    next: upcoming[0],
    saved: saved.map((p) => places.get(p._id) || p),
    listings,
    conversations,
    held,
    heldTotal,
    verificationStatus: verification?.verification_status ?? ('unverified' as VerificationStatus),
    places,
    pins,
  }
}

export type Overview = ReturnType<typeof useOverview>

export function otherParty(c: ConversationItem, isStudent: boolean) {
  return (isStudent ? c.landlord_id?.full_name : c.student_id?.full_name) || c.listing_id?.title || 'Conversation'
}

export function lastMessage(c: ConversationItem) {
  return c.messages?.[c.messages.length - 1]
}
