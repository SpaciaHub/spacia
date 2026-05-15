'use client'

import { Suspense, useState, useEffect, useCallback, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { Search, SlidersHorizontal } from 'lucide-react'
import ListingCard, { ListingData } from '@/components/listings/ListingCard'
import FilterPanel, { Filters, DEFAULT_FILTERS } from '@/components/listings/FilterPanel'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

const SORT_OPTIONS = [
  { label: 'Verified first', value: 'verified' },
  { label: 'Newest', value: 'newest' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Price: High to Low', value: 'price_desc' },
  { label: 'Lowest move-in cost', value: 'total_cost_asc' },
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

function ListingsContent() {
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const initialSearch = searchParams.get('search') ?? ''
  const initialUniversity = searchParams.get('university') ?? ''

  const [savedIds, setSavedIds] = useState<string[]>([])
  const [listings, setListings] = useState<ListingData[]>([])
  const [total, setTotal] = useState(0)
  const [pages, setPages] = useState(1)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [sort, setSort] = useState('verified')
  const [search, setSearch] = useState(initialSearch)
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<Filters>({ ...DEFAULT_FILTERS, university: initialUniversity })

  // Debounced values — what actually triggers the fetch
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch)
  const [debouncedFilters, setDebouncedFilters] = useState<Filters>({ ...DEFAULT_FILTERS, university: initialUniversity })

  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null)
  const filterDebounce = useRef<ReturnType<typeof setTimeout> | null>(null)

  function handleSearch(value: string) {
    setSearch(value)
    setPage(1)
    if (searchDebounce.current) clearTimeout(searchDebounce.current)
    searchDebounce.current = setTimeout(() => setDebouncedSearch(value), 400)
  }

  function handleFilterChange(next: Filters) {
    setFilters(next)
    setPage(1)
    // Checkboxes/selects: 0ms (instant). Price inputs: 500ms.
    const delay = 0
    if (filterDebounce.current) clearTimeout(filterDebounce.current)
    filterDebounce.current = setTimeout(() => setDebouncedFilters(next), delay)
  }

  function handlePriceChange(next: Filters) {
    setFilters(next)
    setPage(1)
    if (filterDebounce.current) clearTimeout(filterDebounce.current)
    filterDebounce.current = setTimeout(() => setDebouncedFilters(next), 500)
  }

  const fetchListings = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string> = { sort, page: String(page) }
      if (debouncedSearch) params.search = debouncedSearch
      if (debouncedFilters.university) params.university = debouncedFilters.university
      if (debouncedFilters.min_price) params.min_price = debouncedFilters.min_price
      if (debouncedFilters.max_price) params.max_price = debouncedFilters.max_price
      if (debouncedFilters.max_total_cost) params.max_total_cost = debouncedFilters.max_total_cost
      if (debouncedFilters.property_types.length) params.property_type = debouncedFilters.property_types.join(',')
      if (debouncedFilters.max_distance) params.max_distance = debouncedFilters.max_distance
      if (debouncedFilters.gender_policy) params.gender_policy = debouncedFilters.gender_policy
      if (debouncedFilters.amenities.length) params.amenities = debouncedFilters.amenities.join(',')
      if (debouncedFilters.verified_only) params.verified_only = 'true'
      if (debouncedFilters.direct_owner_only) params.direct_owner_only = 'true'

      const data = await api.listings.getAll(params) as { listings: ListingData[]; total: number; pages: number }
      setListings(data.listings)
      setTotal(data.total)
      setPages(data.pages)
    } catch {
      setListings([])
    } finally {
      setLoading(false)
    }
  }, [sort, page, debouncedSearch, debouncedFilters])

  useEffect(() => { fetchListings() }, [fetchListings])

  useEffect(() => {
    if (user) {
      api.saved.getIds().then(({ ids }) => setSavedIds(ids)).catch(() => {})
    }
  }, [user])

  function clearFilters() {
    setFilters(DEFAULT_FILTERS)
    setDebouncedFilters(DEFAULT_FILTERS)
    setPage(1)
  }

  const activeFilterCount = [
    debouncedFilters.university,
    debouncedFilters.min_price,
    debouncedFilters.max_price,
    debouncedFilters.max_total_cost,
    debouncedFilters.max_distance,
    debouncedFilters.gender_policy,
    debouncedFilters.verified_only ? 'v' : '',
    debouncedFilters.direct_owner_only ? 'd' : '',
    ...debouncedFilters.property_types,
    ...debouncedFilters.amenities,
  ].filter(Boolean).length

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="bg-zinc-900 border-b border-zinc-800 px-4 py-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="flex-1 flex items-center gap-3 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-2.5">
            <Search className="w-4 h-4 text-zinc-500 shrink-0" />
            <input
              type="text"
              placeholder="Search by university, area, or property type..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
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

      <div className="max-w-7xl mx-auto px-4 py-5 flex flex-col gap-6 sm:px-6 lg:flex-row lg:py-6">
        <aside className={`w-full shrink-0 ${showFilters ? 'block' : 'hidden'} lg:block lg:w-64`}>
          <FilterPanel
            filters={filters}
            onChange={handleFilterChange}
            onPriceChange={handlePriceChange}
            onClear={clearFilters}
          />
        </aside>

        <div className="flex-1">
          <div className="flex flex-col gap-3 mb-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-zinc-500">
              {loading ? 'Loading…' : `${total} listing${total !== 1 ? 's' : ''} found`}
              {activeFilterCount > 0 && !loading && (
                <button onClick={clearFilters} className="ml-2 text-indigo-400 hover:text-indigo-300">
                  Clear filters
                </button>
              )}
            </p>
            <select
              value={sort}
              onChange={(e) => { setSort(e.target.value); setPage(1) }}
              className="h-10 min-w-[190px] rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm leading-10 text-zinc-300 outline-none transition-colors hover:border-zinc-600 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30"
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
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {listings.map((listing) => (
                  <ListingCard key={listing._id} listing={listing} initialSaved={savedIds.includes(listing._id)} />
                ))}
              </div>

              {pages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-4 py-2 rounded-lg text-sm border border-zinc-700 text-zinc-400 hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>
                  {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                        p === page ? 'bg-indigo-600 text-white' : 'border border-zinc-700 text-zinc-400 hover:bg-zinc-800'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    onClick={() => setPage((p) => Math.min(pages, p + 1))}
                    disabled={page === pages}
                    className="px-4 py-2 rounded-lg text-sm border border-zinc-700 text-zinc-400 hover:bg-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ListingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-zinc-950" />}>
      <ListingsContent />
    </Suspense>
  )
}
