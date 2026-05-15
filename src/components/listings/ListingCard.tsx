'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { MapPin, Clock, Shield, Camera, Bookmark, BadgeCheck } from 'lucide-react'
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
  photos: string[]
  landlord_id?: { verification_status?: string }
  updatedAt?: string
  availability_confirmed_at?: string
  proof_verified?: boolean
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
  const score = inspectionScore(listing, verified)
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
    <Link href={`/listings/${listing._id}`} className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden hover:border-zinc-600 transition-colors group">
      {/* Photo */}
      <div className="relative h-44 bg-gradient-to-br from-zinc-700 to-zinc-800">
        {listing.photos?.[0] && (
          <Image
            src={listing.photos[0]}
            alt={listing.title}
            fill
            sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        )}
        {listing.tour_photos && listing.tour_photos.length > 0 && (
          <div className="absolute bottom-2 left-2 bg-zinc-900/90 backdrop-blur-sm border border-zinc-700 rounded-full px-2.5 py-1 text-xs font-medium text-white flex items-center gap-1.5">
            <Camera className="w-3 h-3 text-indigo-400" />
            3D Tour
          </div>
        )}
        {(listing.agency_fee ?? 0) === 0 && (
          <div className="absolute bottom-2 right-2 rounded-full border border-emerald-400/40 bg-zinc-900/90 px-2.5 py-1 text-xs font-semibold text-emerald-300 backdrop-blur-sm">
            No agency fee
          </div>
        )}
        <div className="absolute left-2 top-2 flex items-center gap-1 rounded-full border border-emerald-400/40 bg-zinc-900/90 px-2.5 py-1 text-xs font-semibold text-emerald-300 backdrop-blur-sm">
          <BadgeCheck className="h-3 w-3" />
          {score}% worth seeing
        </div>
        {user && (
          <button
            onClick={toggleSave}
            disabled={saving}
            aria-label={saved ? 'Unsave listing' : 'Save listing'}
            className="absolute top-2 right-2 w-7 h-7 bg-zinc-900/90 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-zinc-800 transition-colors border border-zinc-700"
          >
            <Bookmark
              className={`w-3.5 h-3.5 transition-colors ${saved ? 'text-indigo-400 fill-indigo-400' : 'text-zinc-400'}`}
            />
          </button>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-zinc-500 font-medium">{TYPE_LABELS[listing.property_type] ?? listing.property_type}</span>
          <div className="flex items-center gap-2">
            {listing.lister_type && (
              <span className="text-xs font-medium text-emerald-400">{LISTER_LABELS[listing.lister_type] ?? listing.lister_type}</span>
            )}
            {verified && (
              <span className="flex items-center gap-1 text-xs text-green-400 font-medium">
                <Shield className="w-3 h-3" />
                Verified
              </span>
            )}
          </div>
        </div>
        <p className="font-semibold text-white text-sm mb-0.5 truncate">{listing.title}</p>
        <p className="font-semibold text-white text-sm">
          ₦{formatPrice(listing.price_per_year)} <span className="text-zinc-500 font-normal text-xs">/ year</span>
        </p>
        <p className="mb-2 text-xs text-emerald-400">
          ₦{formatPrice(totalMoveInCost)} total move-in
        </p>
        <div className="flex items-center gap-3 text-xs text-zinc-500">
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {areaFromAddress(listing.address)}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {listing.distance_minutes} min walk
          </span>
        </div>
        {(listing.nearest_gate || listing.transport_cost) && (
          <p className="mt-2 text-xs text-indigo-300">
            {listing.nearest_gate ? `${listing.nearest_gate}` : 'Campus route'}
            {listing.transport_cost ? ` · ₦${formatPrice(listing.transport_cost)} transport` : ''}
          </p>
        )}
        <p className="mt-2 text-[11px] text-zinc-600">{formatConfirmedAt(listing.availability_confirmed_at)} · {formatUpdatedAt(listing.updatedAt)}</p>
      </div>
    </Link>
  )
}
