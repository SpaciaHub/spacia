'use client'

import { useEffect, useState } from 'react'
import { Bookmark } from 'lucide-react'
import Link from 'next/link'
import RequireAuth from '@/components/auth/RequireAuth'
import ListingCard, { ListingData } from '@/components/listings/ListingCard'
import { api } from '@/lib/api'

function SavedContent() {
  const [listings, setListings] = useState<ListingData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.saved.getAll()
      .then((data) => setListings((data as { listings: ListingData[] }).listings ?? []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center">
            <Bookmark className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Saved listings</h1>
            <p className="text-zinc-400 text-sm mt-0.5">Listings you&apos;ve bookmarked</p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden animate-pulse">
                <div className="h-44 bg-zinc-800" />
                <div className="p-4 space-y-2">
                  <div className="h-3 bg-zinc-800 rounded w-1/3" />
                  <div className="h-4 bg-zinc-800 rounded w-2/3" />
                  <div className="h-3 bg-zinc-800 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="text-center py-24">
            <div className="w-16 h-16 bg-zinc-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Bookmark className="w-8 h-8 text-zinc-600" />
            </div>
            <p className="text-zinc-400 font-medium mb-1">No saved listings yet</p>
            <p className="text-zinc-500 text-sm mb-6">Browse listings and tap the bookmark icon to save them here.</p>
            <Link
              href="/listings"
              className="inline-flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors"
            >
              Browse listings
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {listings.map((listing) => (
              <ListingCard key={listing._id} listing={listing} initialSaved={true} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function SavedPage() {
  return (
    <RequireAuth>
      <SavedContent />
    </RequireAuth>
  )
}
