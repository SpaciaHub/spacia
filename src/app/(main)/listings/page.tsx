'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Home,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react'
import ListingCard, { ListingData } from '@/components/listings/ListingCard'
import FilterPanel, { DEFAULT_FILTERS, Filters } from '@/components/listings/FilterPanel'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

const SORT_OPTIONS = [
  { label: 'ProofRank first', value: 'verified' },
  { label: 'Newest', value: 'newest' },
  { label: 'Lowest rent', value: 'price_asc' },
  { label: 'Highest rent', value: 'price_desc' },
  { label: 'Lowest move-in cost', value: 'total_cost_asc' },
  { label: 'Closest to campus', value: 'closest' },
]

const QUICK_GATES: Record<string, string[]> = {
  UNILAG: ['Gate 1', 'Gate 2', 'Akoka', 'Bariga', 'Yaba'],
  UI: ['Main Gate', 'Second Gate', 'Agbowo'],
  ABU: ['Samaru Gate', 'Kongo Campus'],
  OAU: ['Campus Gate', 'Mayfair'],
  UNN: ['Main Gate', 'Odenigwe'],
}

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

function CardSkeleton() {
  return (
    <div className="grid overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 md:grid-cols-[220px_minmax(0,1fr)]">
      <div className="h-52 animate-pulse bg-zinc-800 md:h-full" />
      <div className="space-y-4 p-4">
        <div className="h-4 w-24 animate-pulse rounded bg-zinc-800" />
        <div className="h-5 w-3/4 animate-pulse rounded bg-zinc-800" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-zinc-800" />
        <div className="grid gap-2 sm:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="h-9 animate-pulse rounded bg-zinc-800" />
          ))}
        </div>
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
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch)
  const [debouncedFilters, setDebouncedFilters] = useState<Filters>({ ...DEFAULT_FILTERS, university: initialUniversity })

  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null)
  const filterDebounce = useRef<ReturnType<typeof setTimeout> | null>(null)

  function handleSearch(value: string) {
    setSearch(value)
    setPage(1)
    if (searchDebounce.current) clearTimeout(searchDebounce.current)
    searchDebounce.current = setTimeout(() => setDebouncedSearch(value), 350)
  }

  function handleFilterChange(next: Filters) {
    setFilters(next)
    setPage(1)
    if (filterDebounce.current) clearTimeout(filterDebounce.current)
    filterDebounce.current = setTimeout(() => setDebouncedFilters(next), 0)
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
      if (debouncedFilters.nearest_gate) params.nearest_gate = debouncedFilters.nearest_gate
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
      setTotal(0)
      setPages(1)
    } finally {
      setLoading(false)
    }
  }, [sort, page, debouncedSearch, debouncedFilters])

  useEffect(() => { fetchListings() }, [fetchListings])

  useEffect(() => {
    if (!user) return
    api.saved.getIds().then(({ ids }) => setSavedIds(ids)).catch(() => {})
  }, [user])

  function clearFilters() {
    setFilters(DEFAULT_FILTERS)
    setDebouncedFilters(DEFAULT_FILTERS)
    setPage(1)
  }

  function patchFilters(next: Partial<Filters>) {
    handleFilterChange({ ...filters, ...next })
  }

  const activeFilterCount = [
    filters.university,
    filters.nearest_gate,
    filters.min_price,
    filters.max_price,
    filters.max_total_cost,
    filters.max_distance,
    filters.gender_policy,
    filters.verified_only ? 'verified' : '',
    filters.direct_owner_only ? 'direct' : '',
    ...filters.property_types,
    ...filters.amenities,
  ].filter(Boolean).length

  const quickGates = filters.university
    ? QUICK_GATES[filters.university] ?? []
    : ['Gate 1', 'Gate 2', 'Akoka', 'Bariga', 'Yaba', 'Agbowo']

  const marketStats = useMemo(() => {
    const noAgency = listings.filter((listing) => (listing.agency_fee ?? 0) === 0).length
    const verified = listings.filter((listing) => listing.landlord_id?.verification_status === 'verified').length
    const close = listings.filter((listing) => listing.distance_minutes <= 10).length
    return { noAgency, verified, close }
  }, [listings])

  return (
    <div className="min-h-screen bg-zinc-950">
      <section className="border-b border-zinc-800 bg-zinc-950">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:py-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase text-indigo-300">Student housing search</p>
              <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">Find rooms near campus</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">
                Compare real move-in cost, distance, lister trust, and availability freshness before booking a viewing.
              </p>
            </div>

            <div className="grid grid-cols-3 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 text-center">
              <div className="border-r border-zinc-800 px-4 py-3">
                <p className="text-lg font-bold text-white">{loading ? '-' : marketStats.verified}</p>
                <p className="text-[11px] text-zinc-500">Verified</p>
              </div>
              <div className="border-r border-zinc-800 px-4 py-3">
                <p className="text-lg font-bold text-white">{loading ? '-' : marketStats.noAgency}</p>
                <p className="text-[11px] text-zinc-500">No fee</p>
              </div>
              <div className="px-4 py-3">
                <p className="text-lg font-bold text-white">{loading ? '-' : marketStats.close}</p>
                <p className="text-[11px] text-zinc-500">Close</p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_180px_220px]">
            <label className="flex h-12 min-w-0 items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-900 px-4 transition-colors focus-within:border-indigo-500/60">
              <Search className="h-4 w-4 shrink-0 text-zinc-600" />
              <input
                type="text"
                placeholder="Search university, area, room type, or gate"
                value={search}
                onChange={(event) => handleSearch(event.target.value)}
                className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-600"
              />
              {search && (
                <button type="button" onClick={() => handleSearch('')} className="text-zinc-500 hover:text-white" aria-label="Clear search">
                  <X className="h-4 w-4" />
                </button>
              )}
            </label>

            <select
              value={filters.university}
              onChange={(event) => patchFilters({ university: event.target.value, nearest_gate: '' })}
              className="h-12 rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm text-white outline-none transition-colors focus:border-indigo-500/60"
            >
              <option value="">All schools</option>
              <option value="UNILAG">UNILAG</option>
              <option value="UI">UI</option>
              <option value="ABU">ABU</option>
              <option value="UNN">UNN</option>
              <option value="OAU">OAU</option>
            </select>

            <select
              value={sort}
              onChange={(event) => { setSort(event.target.value); setPage(1) }}
              className="h-12 rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm text-white outline-none transition-colors focus:border-indigo-500/60"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => patchFilters({ verified_only: !filters.verified_only })}
              className={cx(
                'inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold transition-colors',
                filters.verified_only
                  ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-200'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white',
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified listers
            </button>
            <button
              type="button"
              onClick={() => patchFilters({ direct_owner_only: !filters.direct_owner_only })}
              className={cx(
                'inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold transition-colors',
                filters.direct_owner_only
                  ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-200'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white',
              )}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              No agency fee
            </button>
            <button
              type="button"
              onClick={() => patchFilters({ max_distance: filters.max_distance === '10' ? '' : '10' })}
              className={cx(
                'inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold transition-colors',
                filters.max_distance === '10'
                  ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-200'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white',
              )}
            >
              <Home className="h-3.5 w-3.5" />
              Under 10 min
            </button>

            <button
              onClick={() => setShowFilters((current) => !current)}
              className="relative ml-auto inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white lg:hidden"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filters
              {activeFilterCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:py-6">
        <aside className="lg:hidden">
          <AnimatePresence initial={false}>
            {showFilters && (
              <motion.div
                key="filter-mobile"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden"
              >
                <FilterPanel
                  filters={filters}
                  onChange={handleFilterChange}
                  onPriceChange={handlePriceChange}
                  onClear={clearFilters}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </aside>

        <aside className="hidden lg:block">
          <FilterPanel
            filters={filters}
            onChange={handleFilterChange}
            onPriceChange={handlePriceChange}
            onClear={clearFilters}
          />
        </aside>

        <main className="min-w-0">
          <div className="mb-4 flex flex-col gap-3 rounded-lg border border-zinc-800 bg-zinc-900 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-semibold text-white">
                {loading ? 'Loading rooms...' : `${total} available space${total === 1 ? '' : 's'}`}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Sorted by {SORT_OPTIONS.find((option) => option.value === sort)?.label.toLowerCase() || 'best match'}
                {activeFilterCount > 0 ? ` with ${activeFilterCount} active filter${activeFilterCount === 1 ? '' : 's'}` : ''}
              </p>
            </div>
            {activeFilterCount > 0 && (
              <button onClick={clearFilters} className="inline-flex items-center justify-center rounded-md border border-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-400 transition-colors hover:border-zinc-700 hover:text-white">
                Clear filters
              </button>
            )}
          </div>

          {quickGates.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {quickGates.map((gate) => {
                const active = filters.nearest_gate === gate
                return (
                  <button
                    key={gate}
                    type="button"
                    onClick={() => patchFilters({ nearest_gate: active ? '' : gate })}
                    className={cx(
                      'rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors',
                      active
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-zinc-800 bg-zinc-900 text-zinc-500 hover:border-zinc-700 hover:text-zinc-200',
                    )}
                  >
                    {gate}
                  </button>
                )
              })}
            </div>
          )}

          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="skeletons"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-3"
              >
                {Array.from({ length: 5 }).map((_, index) => <CardSkeleton key={index} />)}
              </motion.div>
            ) : listings.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-20 text-center"
              >
                <Sparkles className="mx-auto h-10 w-10 text-zinc-700" />
                <p className="mt-4 text-sm font-semibold text-white">No matching rooms</p>
                <p className="mt-1 text-sm text-zinc-500">Try clearing one filter or searching another campus area.</p>
                <button onClick={clearFilters} className="mt-5 rounded-md bg-white px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-200">
                  Clear all filters
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="results"
                initial="hidden"
                animate="show"
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.035 } } }}
                className="space-y-3"
              >
                {listings.map((listing) => (
                  <motion.div
                    key={listing._id}
                    variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
                    transition={{ duration: 0.28 }}
                  >
                    <ListingCard listing={listing} initialSaved={savedIds.includes(listing._id)} />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {pages > 1 && !loading && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              <button
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page === 1}
                className="inline-flex items-center gap-2 rounded-md border border-zinc-800 px-3 py-2 text-sm font-semibold text-zinc-400 transition-colors hover:border-zinc-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              {Array.from({ length: pages }, (_, index) => index + 1).map((pageNumber) => (
                <button
                  key={pageNumber}
                  onClick={() => setPage(pageNumber)}
                  className={cx(
                    'h-10 w-10 rounded-md text-sm font-semibold transition-colors',
                    pageNumber === page
                      ? 'bg-indigo-600 text-white'
                      : 'border border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-white',
                  )}
                >
                  {pageNumber}
                </button>
              ))}
              <button
                onClick={() => setPage((current) => Math.min(pages, current + 1))}
                disabled={page === pages}
                className="inline-flex items-center gap-2 rounded-md border border-zinc-800 px-3 py-2 text-sm font-semibold text-zinc-400 transition-colors hover:border-zinc-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </main>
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
