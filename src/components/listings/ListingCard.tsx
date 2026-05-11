'use client'

import Link from 'next/link'
import { useState } from 'react'
import { MapPin, Clock, Shield, Camera, Bookmark } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

export interface ListingData {
  _id: string
  title: string
  property_type: string
  price_per_year: number
  distance_minutes: number
  address: string
  nearest_university: string
  has_360_tour: boolean
  tour_photos?: string[]
  photos: string[]
  landlord_id?: { verification_status?: string }
}

const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

function formatPrice(n: number) {
  return n.toLocaleString('en-NG')
}

function areaFromAddress(address: string) {
  return address.split(',')[0] ?? address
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
          <img src={listing.photos[0]} alt={listing.title} className="w-full h-full object-cover" />
        )}
        {listing.tour_photos && listing.tour_photos.length > 0 && (
          <div className="absolute bottom-2 left-2 bg-zinc-900/90 backdrop-blur-sm border border-zinc-700 rounded-full px-2.5 py-1 text-xs font-medium text-white flex items-center gap-1.5">
            <Camera className="w-3 h-3 text-indigo-400" />
            3D Tour
          </div>
        )}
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
          {verified && (
            <span className="flex items-center gap-1 text-xs text-green-400 font-medium">
              <Shield className="w-3 h-3" />
              Verified
            </span>
          )}
        </div>
        <p className="font-semibold text-white text-sm mb-0.5 truncate">{listing.title}</p>
        <p className="font-semibold text-white text-sm mb-2">
          ₦{formatPrice(listing.price_per_year)} <span className="text-zinc-500 font-normal text-xs">/ year</span>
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
      </div>
    </Link>
  )
}
