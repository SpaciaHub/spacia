'use client'

import { useEffect, useState } from 'react'
import { Bookmark, Check, Scale, X } from 'lucide-react'
import Link from 'next/link'
import RequireAuth from '@/components/auth/RequireAuth'
import type { ListingData } from '@/components/listings/ListingCard'
import SfListingCard from '@/components/listings/sf/SfListingCard'
import { api } from '@/lib/api'

interface ComparableListing extends ListingData {
  bathroom_type?: string
  furnishing?: string
  gender_policy?: string
  rooms_available?: number
  amenities?: string[]
}

const LISTER_LABELS: Record<string, string> = {
  direct_owner: 'Direct owner',
  landlord: 'Landlord',
  agent: 'Agent',
}

const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

function formatPrice(value: number) {
  return `₦${value.toLocaleString('en-NG')}`
}

function SavedContent() {
  const [listings, setListings] = useState<ComparableListing[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  useEffect(() => {
    api.saved.getAll()
      .then((data) => setListings((data as { listings: ComparableListing[] }).listings ?? []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const selectedListings = selectedIds
    .map((id) => listings.find((listing) => listing._id === id))
    .filter((listing): listing is ComparableListing => Boolean(listing))

  function toggleCompare(id: string) {
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id)
      if (current.length >= 3) return current
      return [...current, id]
    })
  }

  const comparisonRows = [
    { label: 'Rent', values: selectedListings.map((item) => `${formatPrice(item.price_per_year)}/year`) },
    { label: 'Total move-in', values: selectedListings.map((item) => formatPrice(item.total_move_in_cost ?? item.price_per_year)) },
    { label: 'Lister', values: selectedListings.map((item) => item.lister_type ? LISTER_LABELS[item.lister_type] : 'Not stated') },
    { label: 'Nearest gate', values: selectedListings.map((item) => item.nearest_gate ?? item.nearest_university) },
    { label: 'Transport', values: selectedListings.map((item) => item.transport_cost ? formatPrice(item.transport_cost) : 'Not stated') },
    { label: 'Proof shown', values: selectedListings.map((item) => `${Object.values(item.room_proof ?? {}).filter(Boolean).length}/6`) },
    { label: 'Distance', values: selectedListings.map((item) => `${item.distance_minutes} min walk`) },
    { label: 'Type', values: selectedListings.map((item) => TYPE_LABELS[item.property_type] ?? item.property_type) },
    { label: 'University', values: selectedListings.map((item) => item.nearest_university) },
    { label: 'Verified', values: selectedListings.map((item) => item.landlord_id?.verification_status === 'verified' ? 'Yes' : 'No') },
    { label: '360 tour', values: selectedListings.map((item) => item.tour_photos?.length || item.has_360_tour ? 'Yes' : 'No') },
    { label: 'Furnishing', values: selectedListings.map((item) => item.furnishing?.replace('_', '-') ?? 'Not stated') },
    { label: 'Rooms left', values: selectedListings.map((item) => String(item.rooms_available ?? 'Not stated')) },
    { label: 'Amenities', values: selectedListings.map((item) => item.amenities?.length ? item.amenities.slice(0, 4).join(', ') : 'Not stated') },
  ]

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-6xl mx-auto px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center">
              <Bookmark className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Saved listings</h1>
              <p className="text-zinc-400 text-sm mt-0.5">Pick up to 3 saved spaces and compare them side by side</p>
            </div>
          </div>
          {selectedIds.length > 0 && (
            <button
              onClick={() => setSelectedIds([])}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-900"
            >
              <X className="h-4 w-4" />
              Clear comparison
            </button>
          )}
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
          <>
            {selectedListings.length >= 2 && (
              <div className="mb-8 rounded-2xl border border-indigo-500/30 bg-indigo-950/20 p-4">
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300">
                    <Scale className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="font-semibold text-white">Compare saved spaces</h2>
                    <p className="text-xs text-zinc-400">Showing {selectedListings.length} of 3 selected listings</p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <div className="min-w-[640px]">
                    <div className="grid gap-3" style={{ gridTemplateColumns: `150px repeat(${selectedListings.length}, minmax(170px, 1fr))` }}>
                      <div />
                      {selectedListings.map((listing) => (
                        <Link key={listing._id} href={`/listings/${listing._id}`} className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 transition-colors hover:border-indigo-500/50">
                          <p className="line-clamp-2 text-sm font-semibold text-white">{listing.title}</p>
                          <p className="mt-1 text-xs text-zinc-500">{listing.address.split(',')[0]}</p>
                        </Link>
                      ))}
                      {comparisonRows.map((row) => (
                        <div key={row.label} className="contents">
                          <div className="rounded-lg bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-500">{row.label}</div>
                          {row.values.map((value, index) => (
                            <div key={`${row.label}-${selectedListings[index]._id}`} className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm capitalize text-zinc-200">
                              {value}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <p className="mb-4 text-sm text-zinc-500">{selectedIds.length}/3 selected for comparison</p>
            <div className="grid grid-cols-1 gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((listing, index) => {
                const selected = selectedIds.includes(listing._id)
                const disabled = !selected && selectedIds.length >= 3

                return (
                  <div key={listing._id} className={`rounded-[22px] p-2 ring-1 transition-colors ${selected ? 'ring-[var(--mo-signal)]' : 'ring-transparent'}`}>
                    <SfListingCard listing={listing} index={index} initialSaved={true} />
                    <div className="px-2 pb-2 pt-2">
                      <button
                        onClick={() => toggleCompare(listing._id)}
                        disabled={disabled}
                        className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                          selected
                            ? 'border-indigo-500 bg-indigo-600 text-white'
                            : disabled
                              ? 'cursor-not-allowed border-zinc-800 text-zinc-600'
                              : 'border-zinc-700 text-zinc-300 hover:bg-zinc-900'
                        }`}
                      >
                        {selected ? <Check className="h-4 w-4" /> : <Scale className="h-4 w-4" />}
                        {selected ? 'Selected' : disabled ? 'Max 3 selected' : 'Compare'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function SavedPage() {
  return (
    <RequireAuth role="student">
      <SavedContent />
    </RequireAuth>
  )
}
