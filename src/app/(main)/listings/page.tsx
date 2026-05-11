'use client'

import { useState, useEffect, useCallback } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'
import ListingCard, { ListingData } from '@/components/listings/ListingCard'
import FilterPanel, { Filters, DEFAULT_FILTERS } from '@/components/listings/FilterPanel'
import { api } from '@/lib/api'

const SORT_OPTIONS = [
  { label: 'Verified first', value: 'verified' },
  { label: 'Newest', value: 'newest' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Price: High to Low', value: 'price_desc' },
  { label: 'Closest to campus', value: 'closest' },
]

function CardSkeleton() {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden animate-pulse">
      <div className="h-44 bg-zinc-800" />
      <div className="p-4 space-y-2">
        <div className="h-3 bg-zinc-800 rounded w-1/3" />
        <div className="h-4 bg-zinc-800 rounded w-2/3" />
        <div className="h-3 bg-zinc-800 rounded w-1/2" />
      </div>
    </div>
  )
}

export default function ListingsPage() {
  const [listings, setListings] = useState<ListingData[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [sort, setSort] = useState('verified')
  const [search, setSearch] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState<Filters>(DEFAULT_FILTERS)

  const fetchListings = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = { sort }
      if (search) params.search = search
      if (appliedFilters.university) params.university = appliedFilters.university
      if (appliedFilters.min_price) params.min_price = appliedFilters.min_price
      if (appliedFilters.max_price) params.max_price = appliedFilters.max_price
      if (appliedFilters.property_types.length) params.property_type = appliedFilters.property_types.join(',')
      if (appliedFilters.max_distance) params.max_distance = appliedFilters.max_distance
      if (appliedFilters.gender_policy) params.gender_policy = appliedFilters.gender_policy
      if (appliedFilters.amenities.length) params.amenities = appliedFilters.amenities.join(',')
      if (appliedFilters.verified_only) params.verified_only = 'true'

      const data = await api.listings.getAll(params) as { listings: ListingData[]; total: number }
      setListings(data.listings)
      setTotal(data.total)
    } catch {
      setListings([])
    } finally {
      setLoading(false)
    }
  }, [sort, search, appliedFilters])

  useEffect(() => { fetchListings() }, [fetchListings])

  const activeFilterCount = [
    appliedFilters.university,
    appliedFilters.min_price,
    appliedFilters.max_price,
    appliedFilters.max_distance,
    appliedFilters.gender_policy,
    appliedFilters.verified_only ? 'v' : '',
    ...appliedFilters.property_types,
    ...appliedFilters.amenities,
  ].filter(Boolean).length

  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Header */}
      <div className="bg-zinc-900 border-b border-zinc-800 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center gap-4">
          <div className="flex-1 flex items-center gap-3 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5">
            <Search className="w-4 h-4 text-zinc-500 shrink-0" />
            <input
              type="text"
              placeholder="Search by university, area, or property type..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 bg-transparent outline-none text-sm text-white placeholder-zinc-500"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 border border-zinc-700 rounded-xl px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 transition-colors lg:hidden relative"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-indigo-600 text-white text-[10px] rounded-full flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-6 flex gap-6">
        {/* Filter sidebar */}
        <aside className={`w-64 shrink-0 ${showFilters ? 'block' : 'hidden'} lg:block`}>
          <FilterPanel
            filters={filters}
            onChange={setFilters}
            onApply={() => {
              setAppliedFilters(filters)
              setShowFilters(false)
            }}
          />
        </aside>

        {/* Listings grid */}
        <div className="flex-1">
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-zinc-500">
              {loading ? 'Loading…' : `${total} listing${total !== 1 ? 's' : ''} found`}
              {activeFilterCount > 0 && !loading && (
                <button
                  onClick={() => { setFilters(DEFAULT_FILTERS); setAppliedFilters(DEFAULT_FILTERS) }}
                  className="ml-2 text-indigo-400 hover:text-indigo-300"
                >
                  Clear filters
                </button>
              )}
            </p>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="text-sm bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-1.5 outline-none text-zinc-300"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
            </div>
          ) : listings.length === 0 ? (
            <div className="text-center py-24">
              <p className="text-zinc-500 text-sm">No listings found. Try adjusting your filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {listings.map((listing) => (
                <ListingCard key={listing._id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
