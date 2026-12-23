'use client'

import { Suspense, useState, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, SlidersHorizontal } from 'lucide-react'
import type { ListingData } from '@/components/listings/ListingCard'
import { type Filters, DEFAULT_FILTERS } from '@/components/listings/FilterPanel'
import SfListingCard, { SfCardSkeleton } from '@/components/listings/sf/SfListingCard'
import SfFilters from '@/components/listings/sf/SfFilters'
import RevealLines, { Em } from '@/components/landing/RevealLines'
import SchoolPicker from '@/components/SchoolPicker'
import SchoolInterest from '@/components/SchoolInterest'
import { findSchool, gatesFor, useDirectory } from '@/lib/directory'
import { api } from '@/lib/api'
import useSWR from 'swr'
import { useTabData } from '@/lib/useTabData'
import { useAuth } from '@/context/AuthContext'

const SORT_OPTIONS = [
  { label: 'ProofRank first', value: 'verified' },
  { label: 'Newest', value: 'newest' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Price: High to Low', value: 'price_desc' },
  { label: 'Lowest move-in cost', value: 'total_cost_asc' },
  { label: 'Closest to campus', value: 'closest' },
]


function ListingsContent() {
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const initialSearch = searchParams.get('search') ?? ''
  const initialUniversity = searchParams.get('university') ?? ''

  const { data: savedData } = useTabData<{ ids: string[] }>(user?.role === 'student' ? 'savedIds' : null)
  const savedIds = savedData?.ids ?? []
  const [page, setPage] = useState(1)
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

  const { data, isLoading: loading } = useSWR(
    ['rooms', params],
    () => api.listings.getAll(params) as Promise<{ listings: ListingData[]; total: number; pages: number }>
  )
  const { listings = [], total = 0, pages = 1 } = data ?? {}

  function clearFilters() {
    if (filterDebounce.current) clearTimeout(filterDebounce.current)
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
  const { schools, featured } = useDirectory()
  const school = findSchool(schools, debouncedFilters.university)
  const quickGates = debouncedFilters.university ? gatesFor(school) : [...new Set(featured.flatMap(gatesFor))].slice(0, 6)
  const interestSchool = school || findSchool(schools, debouncedSearch)
  const shortcuts = [...new Set(['', ...featured.map(s => s.code), filters.university])]

  function pickSchool(code: string) {
    if (findSchool(schools, search)) handleSearch('')
    handleFilterChange({ ...filters, university: code, nearest_gate: '' })
  }

  // Filters without the school, which has its own row above.
  const sheetCount = activeFilterCount - (debouncedFilters.university ? 1 : 0)

  return (
    <div className="min-h-screen">
      <section className="mx-auto max-w-[1600px] px-4 pb-8 pt-10 sm:px-6 lg:px-10 lg:pb-10 lg:pt-16">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-x-10">
          <div className="lg:col-span-8">
            <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted">
              <span className="text-[var(--mo-signal)]">[01]</span> Rooms · {school ? school.name : 'All schools'}
            </p>
            <RevealLines
              as="h1"
              immediate
              key={school?.code ?? 'all'}
              className="mt-4 font-display text-[clamp(3rem,7.5vw,7.5rem)] font-semibold leading-[0.9] tracking-[-0.055em] text-ink"
              lines={[
                'Rooms near',
                <span key="em">
                  <Em><span className="text-[var(--mo-signal)]">{school ? school.code : 'campus'}</span></Em>.
                </span>,
              ]}
            />
          </div>
          <div className="lg:col-span-4">
            <p className="max-w-sm text-base leading-7 text-ink-muted lg:ml-auto">
              Exact rent and every fee, the walk to your gate, and who is behind each listing.
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-10">
          <label className="flex min-w-0 items-center gap-4 border-b border-ink pb-3 transition-colors focus-within:border-[var(--mo-signal)]">
            <Search className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
            <span className="sr-only">Search rooms</span>
            <input
              type="text"
              placeholder="School, area, gate or room type"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="min-w-0 flex-1 bg-transparent text-xl tracking-[-0.02em] text-ink outline-none placeholder:text-ink-muted sm:text-2xl"
            />
            {search && (
              <button type="button" onClick={() => handleSearch('')} className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted hover:text-ink">
                [Clear]
              </button>
            )}
          </label>
          <div className="flex items-end gap-3">
            <label className="min-w-0 flex-1 lg:w-56 lg:flex-none">
              <span className="font-label text-[10px] uppercase tracking-[0.12em] text-ink-muted">Sort</span>
              <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1) }} className="ls-field">
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => setShowFilters(true)}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm font-medium text-ink hover:border-ink lg:hidden"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Filters
              {sheetCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--mo-signal)] px-1 font-label text-[10px] text-[var(--mo-on-signal)]">{sheetCount}</span>
              )}
            </button>
          </div>
        </div>

        <div className="mt-8 border-y border-line">
          <div className="pt-4 sm:max-w-md">
            <SchoolPicker value={filters.university} onChange={pickSchool} />
          </div>
          <div className="no-scrollbar -mx-4 flex items-baseline gap-6 overflow-x-auto px-4 py-4 sm:mx-0 sm:px-0 lg:gap-9">
            {shortcuts.map((code) => {
              const active = debouncedFilters.university === code
              return (
                <button
                  key={code || 'all'}
                  type="button"
                  onClick={() => pickSchool(code)}
                  aria-pressed={active}
                  className={`shrink-0 text-[clamp(1.6rem,3vw,2.6rem)] leading-none tracking-[-0.04em] transition-colors duration-300 ${
                    active ? 'font-editorial italic text-[var(--mo-signal)]' : 'font-display font-medium text-ink-muted hover:text-ink'
                  }`}
                >
                  {code || 'All'}
                </button>
              )
            })}
          </div>
          {quickGates.length > 0 && (
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto border-t border-line px-4 py-3 sm:mx-0 sm:px-0">
              <span className="shrink-0 self-center pr-2 font-label text-[10px] uppercase tracking-[0.14em] text-ink-muted">Near</span>
              {quickGates.map((gate) => {
                const active = filters.nearest_gate === gate
                return (
                  <button
                    key={gate}
                    type="button"
                    onClick={() => handleFilterChange({ ...filters, nearest_gate: active ? '' : gate })}
                    aria-pressed={active}
                    className={`shrink-0 rounded-full border px-3 py-1 font-label text-[11px] uppercase tracking-[0.1em] transition-colors ${
                      active ? 'border-[var(--mo-signal)] bg-[var(--mo-signal)] text-[var(--mo-on-signal)]' : 'border-line text-ink-muted hover:border-ink hover:text-ink'
                    }`}
                  >
                    {gate}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto grid max-w-[1600px] gap-10 px-4 pb-24 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-14 lg:px-10">
        <aside className="hidden lg:block">
          <div className="sticky top-[92px] max-h-[calc(100vh-110px)] overflow-y-auto pb-8 pr-2 no-scrollbar">
            <SfFilters filters={filters} onChange={handleFilterChange} onPriceChange={handlePriceChange} onClear={clearFilters} showSchool={false} />
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3 font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted">
            <p aria-live="polite">
              {loading ? 'Loading rooms…' : (
                <>
                  <span className="text-ink">{total}</span> room{total !== 1 ? 's' : ''}
                  {pages > 1 ? ` · page ${page} of ${pages}` : ''}
                </>
              )}
            </p>
            {activeFilterCount > 0 && !loading && (
              <button type="button" onClick={clearFilters} className="text-[var(--mo-signal)] hover:underline">[Clear filters]</button>
            )}
          </div>

          <AnimatePresence initial={false} mode="wait">
            {loading ? (
              <motion.div key="skeletons" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => <SfCardSkeleton key={i} />)}
              </motion.div>
            ) : listings.length === 0 ? (
              <motion.div key="empty" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="border-t border-line py-20">
                <p className="-rotate-2 font-hand text-3xl text-[var(--mo-signal)]">nothing here yet…</p>
                <p className="mt-4 max-w-md text-2xl font-semibold leading-tight tracking-[-0.03em] text-ink">No rooms match these filters.</p>
                <p className="mt-2 max-w-md text-ink-muted">Try another gate, a wider price range or a longer walk.</p>
                <div className="mt-6 flex flex-wrap items-center gap-3 [&>*]:!mt-0">
                  {interestSchool?.count === 0 && <SchoolInterest code={interestSchool.code} />}
                  {activeFilterCount > 0 && (
                    <button type="button" onClick={clearFilters} className="rounded-full bg-[var(--mo-signal)] px-5 py-2.5 text-sm font-semibold text-[var(--mo-on-signal)] hover:opacity-90">
                      Clear filters
                    </button>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div key={`grid-${page}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <motion.div
                  initial={false}
                  animate="show"
                  variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } } }}
                  className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-3"
                >
                  {listings.map((listing, i) => (
                    <SfListingCard key={listing._id} listing={listing} index={i} initialSaved={savedIds.includes(listing._id)} />
                  ))}
                </motion.div>

                {pages > 1 && (
                  <nav aria-label="Pages" className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 font-label text-[11px] uppercase tracking-[0.12em]">
                    <button
                      type="button"
                      onClick={() => { setPage((p) => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                      disabled={page === 1}
                      className="text-ink hover:text-[var(--mo-signal)] disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      [← Previous]
                    </button>
                    <div className="flex flex-wrap gap-1">
                      {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                          aria-current={p === page ? 'page' : undefined}
                          className={`h-9 min-w-9 rounded-full px-2 tabular-nums transition-colors ${p === page ? 'bg-[var(--mo-signal)] text-[var(--mo-on-signal)]' : 'text-ink-muted hover:text-ink'}`}
                        >
                          {String(p).padStart(2, '0')}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => { setPage((p) => Math.min(pages, p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                      disabled={page === pages}
                      className="text-ink hover:text-[var(--mo-signal)] disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      [Next →]
                    </button>
                  </nav>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile filters: a full-screen sheet, opened like the homepage menu. */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Filters"
            className="fixed inset-0 z-[80] flex flex-col bg-paper text-ink lg:hidden"
            initial={{ clipPath: 'inset(100% 0 0 0)' }}
            animate={{ clipPath: 'inset(0% 0 0 0)' }}
            exit={{ clipPath: 'inset(100% 0 0 0)' }}
            transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted"><span className="text-[var(--mo-signal)]">[F]</span> Filter rooms</p>
              <button type="button" onClick={() => setShowFilters(false)} className="font-label text-[11px] uppercase tracking-[0.12em]">[X] Close</button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-6">
              <SfFilters filters={filters} onChange={handleFilterChange} onPriceChange={handlePriceChange} onClear={clearFilters} showSchool={false} />
            </div>
            <div className="border-t border-line px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
              <button type="button" onClick={() => setShowFilters(false)} className="w-full rounded-full bg-[var(--mo-signal)] py-3.5 text-sm font-semibold text-[var(--mo-on-signal)]">
                {loading ? 'Updating…' : `Show ${total} room${total !== 1 ? 's' : ''}`}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function ListingsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <ListingsContent />
    </Suspense>
  )
}
