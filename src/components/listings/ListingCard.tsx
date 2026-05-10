'use client'

import Link from 'next/link'
import { MapPin, Clock, Shield, Camera, Bookmark } from 'lucide-react'

const SAMPLE = [
  { type: 'Self-contain', price: '350,000', distance: 5, area: 'Akoka', verified: true, has360: true },
  { type: 'Single room', price: '180,000', distance: 3, area: 'Yaba', verified: true, has360: false },
  { type: 'Mini flat', price: '500,000', distance: 8, area: 'Bariga', verified: false, has360: true },
  { type: 'Shared room', price: '100,000', distance: 2, area: 'Akoka', verified: true, has360: false },
  { type: 'Flat', price: '750,000', distance: 10, area: 'Shomolu', verified: false, has360: false },
  { type: 'Self-contain', price: '400,000', distance: 6, area: 'Yaba', verified: true, has360: true },
  { type: 'Single room', price: '150,000', distance: 4, area: 'Akoka', verified: true, has360: false },
  { type: 'Mini flat', price: '450,000', distance: 7, area: 'Bariga', verified: false, has360: false },
  { type: 'Self-contain', price: '320,000', distance: 5, area: 'Yaba', verified: true, has360: true },
]

export default function ListingCard({ index }: { index: number }) {
  const listing = SAMPLE[index % SAMPLE.length]

  return (
    <Link href={`/listings/${index + 1}`} className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-md transition-shadow group">
      {/* Photo */}
      <div className="relative h-44 bg-gradient-to-br from-gray-200 to-gray-300">
        {listing.has360 && (
          <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm rounded-lg px-2 py-1 text-xs font-medium text-indigo-600 flex items-center gap-1">
            <Camera className="w-3 h-3" />
            360°
          </div>
        )}
        <button
          onClick={(e) => e.preventDefault()}
          className="absolute top-2 right-2 w-7 h-7 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white transition-colors"
        >
          <Bookmark className="w-3.5 h-3.5 text-gray-600" />
        </button>
      </div>

      {/* Info */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-gray-500 font-medium">{listing.type}</span>
          {listing.verified && (
            <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
              <Shield className="w-3 h-3" />
              Verified
            </span>
          )}
        </div>
        <p className="font-semibold text-gray-900 text-sm mb-2">
          ₦{listing.price} <span className="text-gray-400 font-normal text-xs">/ year</span>
        </p>
        <div className="flex items-center gap-3 text-xs text-gray-400">
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {listing.area}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {listing.distance} min walk
          </span>
        </div>
      </div>
    </Link>
  )
}
