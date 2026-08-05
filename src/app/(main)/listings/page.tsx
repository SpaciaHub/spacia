'use client'

import { Suspense, useState, useEffect, useCallback, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight } from 'lucide-react'
import ListingCard, { ListingData } from '@/components/listings/ListingCard'
import FilterPanel, { Filters, DEFAULT_FILTERS } from '@/components/listings/FilterPanel'
import LoupeSurface from '@/components/effects/LoupeSurface'
import DustMotes from '@/components/effects/DustMotes'
import { AnimatedNumber } from '@/components/motion/Interactions'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

const SORT_OPTIONS = [
  { label: 'ProofRank first', value: 'verified' },
  { label: 'Newest', value: 'newest' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Price: High to Low', value: 'price_desc' },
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

function CardSkeleton() {
  return (
    <div
      className="loupe-mount-loading overflow-hidden rounded-md border"
      style={{ borderColor: 'var(--loupe-mount-border)', background: 'var(--loupe-mount-bg)' }}
    >
      <div className="h-48 sm:h-44" style={{ background: 'var(--loupe-bg)' }} />
      <div className="space-y-2.5 p-4">
        <div className="h-3 w-1/3 rounded" style={{ background: 'var(--loupe-bg)' }} />
        <div className="h-4 w-2/3 rounded" style={{ background: 'var(--loupe-bg)' }} />
        <div className="h-3 w-1/2 rounded" style={{ background: 'var(--loupe-bg)' }} />
        <div className="mt-3 h-3 w-1/4 rounded" style={{ background: 'var(--loupe-bg)' }} />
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
    debouncedFilters.nearest_gate,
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
  const quickGates = debouncedFilters.university
    ? QUICK_GATES[debouncedFilters.university] ?? []
    : ['Gate 1', 'Gate 2', 'Akoka', 'Bariga', 'Yaba', 'Agbowo']

  return (
    <div className="relative min-h-screen">
      <LoupeSurface />
      <div
        className="relative overflow-hidden border-b px-4 py-4 sm:px-6"
        style={{ borderColor: 'var(--loupe-rail-border)', background: 'var(--loupe-rail-bg)' }}
      >
        <div className="absolute inset-0">
          <DustMotes />
        </div>
        <div className="relative mx-auto max-w-7xl">
          <motion.div
            className="mb-4"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--loupe-ink-secondary)' }}>
              The light table
            </p>
            <h1 className="mt-1 text-xl font-semibold sm:text-2xl" style={{ color: 'var(--loupe-ink)' }}>Find student rooms</h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--loupe-ink-secondary)' }}>Browse verified spaces, real fees, and campus distance before you call anyone.</p>
          </motion.div>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
          <div
            className="flex min-w-0 items-center gap-3 rounded-md border px-4 py-3"
            style={{ borderColor: 'var(--loupe-mount-border)', background: 'var(--loupe-bg)' }}
          >
            <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--loupe-ink-secondary)' }} />
            <input
              type="text"
              placeholder="SEARCH THE ARCHIVE — university, area, room type"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="min-w-0 flex-1 bg-transparent font-mono text-sm outline-none placeholder:text-[11px] placeholder:uppercase placeholder:tracking-wider"
              style={{ color: 'var(--loupe-ink)' }}
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="relative flex w-full items-center justify-center gap-2 rounded-md border px-4 py-3 text-sm font-medium transition-colors sm:w-auto lg:hidden"
            style={{ borderColor: 'var(--loupe-mount-border)', color: 'var(--loupe-ink)' }}
          >
            <SlidersHorizontal className="w-4 h-4" />
            Open control rail
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--loupe-stamp)] text-[10px] text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
          </div>
        </div>
      </div>

      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:gap-6 lg:py-6">
        <aside className="w-full shrink-0 lg:w-64">
          {/* Mobile: animated slide */}
          <AnimatePresence initial={false}>
            {showFilters && (
              <motion.div
                key="filter-mobile"
                initial={{ opacity: 0, height: 0, y: -8 }}
                animate={{ opacity: 1, height: 'auto', y: 0 }}
                exit={{ opacity: 0, height: 0, y: -8 }}
                transition={{ duration: 0.28, ease: [0.25, 1, 0.5, 1] }}
                className="overflow-hidden lg:hidden"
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
          {/* Desktop: always visible */}
          <div className="hidden lg:block">
            <FilterPanel
              filters={filters}
              onChange={handleFilterChange}
              onPriceChange={handlePriceChange}
              onClear={clearFilters}
            />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="font-mono text-sm" style={{ color: 'var(--loupe-ink-secondary)' }}>
              {loading ? 'Loading…' : (
                <>
                  <AnimatedNumber value={total} className="tabular-nums" /> listing{total !== 1 ? 's' : ''} found
                </>
              )}
              {activeFilterCount > 0 && !loading && (
                <button onClick={clearFilters} className="ml-2 text-indigo-400 hover:text-indigo-300">
                  Clear filters
                </button>
              )}
            </p>
            <select
              value={sort}
              onChange={(e) => { setSort(e.target.value); setPage(1) }}
              className="h-11 w-full rounded-md border px-3 font-mono text-sm leading-10 outline-none transition-colors focus:ring-2 focus:ring-indigo-500/30 sm:w-[210px]"
              style={{ borderColor: 'var(--loupe-mount-border)', background: 'var(--loupe-bg)', color: 'var(--loupe-ink)' }}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {quickGates.length > 0 && (
            <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
              {quickGates.map((gate) => {
                const active = filters.nearest_gate === gate
                return (
                  <button
                    key={gate}
                    type="button"
                    onClick={() => handleFilterChange({ ...filters, nearest_gate: active ? '' : gate })}
                    className="shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
                    style={
                      active
                        ? { borderColor: 'var(--loupe-stamp)', background: 'color-mix(in srgb, var(--loupe-stamp) 15%, transparent)', color: 'var(--loupe-stamp)' }
                        : { borderColor: 'var(--loupe-mount-border)', color: 'var(--loupe-ink-secondary)' }
                    }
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
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
            >
              {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
            </motion.div>
          ) : listings.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="relative overflow-hidden rounded-md border py-24 text-center"
              style={{ borderColor: 'var(--loupe-mount-border)', background: 'var(--loupe-mount-bg)' }}
            >
              <div className="absolute inset-0">
                <DustMotes />
              </div>
              <p className="relative font-mono text-sm uppercase tracking-wider" style={{ color: 'var(--loupe-ink-secondary)' }}>
                No frames on this roll — adjust your filters.
              </p>
            </motion.div>
          ) : (
            <>
              <motion.div
                key="grid"
                initial="hidden"
                animate="show"
                variants={{
                  hidden: {},
                  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
                }}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
              >
                {listings.map((listing) => (
                  <ListingCard key={listing._id} listing={listing} initialSaved={savedIds.includes(listing._id)} />
                ))}
              </motion.div>

              {pages > 1 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="mt-8 flex flex-wrap items-center justify-center gap-2 rounded-full border px-3 py-2"
                  style={{ borderColor: 'var(--loupe-rail-border)', background: 'var(--loupe-rail-bg)' }}
                >
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    aria-label="Previous page"
                    className="flex h-8 w-8 items-center justify-center rounded-full transition-colors disabled:opacity-30"
                    style={{ color: 'var(--loupe-ink-secondary)' }}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      aria-label={`Page ${p}`}
                      aria-current={p === page ? 'page' : undefined}
                      className="flex h-7 w-7 items-center justify-center rounded-full border font-mono text-[11px] font-medium transition-all"
                      style={
                        p === page
                          ? { borderColor: 'var(--loupe-stamp)', background: 'var(--loupe-stamp)', color: '#fff', boxShadow: '0 0 0 3px color-mix(in srgb, var(--loupe-stamp) 25%, transparent)' }
                          : { borderColor: 'var(--loupe-mount-border)', color: 'var(--loupe-ink-secondary)' }
                      }
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    onClick={() => setPage((p) => Math.min(pages, p + 1))}
                    disabled={page === pages}
                    aria-label="Next page"
                    className="flex h-8 w-8 items-center justify-center rounded-full transition-colors disabled:opacity-30"
                    style={{ color: 'var(--loupe-ink-secondary)' }}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </motion.div>
              )}
            </>
          )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

export default function ListingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" style={{ background: 'var(--loupe-bg)' }} />}>
      <ListingsContent />
    </Suspense>
  )
}
