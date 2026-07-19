'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BadgeCheck,
  Bath,
  BedDouble,
  Bookmark,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Home,
  Image as ImageIcon,
  MapPin,
  MapPinned,
  MessageCircle,
  Phone,
  Ruler,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Video,
  X,
} from 'lucide-react'
import { ListingData } from '@/components/listings/ListingCard'
import FilterPanel, { DEFAULT_FILTERS, Filters } from '@/components/listings/FilterPanel'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

type MediaMode = 'photos' | 'video' | 'floorplan' | 'map' | 'walkthrough'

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

const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

const ROOM_STOPS = ['Exterior', 'Living area', 'Kitchen', 'Bedroom', 'Bathroom', 'Surroundings']

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

function money(value?: number) {
  return `NGN ${(value ?? 0).toLocaleString('en-NG')}`
}

function totalMoveInCost(listing: ListingData) {
  return listing.total_move_in_cost ?? (
    listing.price_per_year +
    (listing.agency_fee ?? 0) +
    (listing.agreement_fee ?? 0) +
    (listing.caution_fee ?? 0) +
    (listing.service_charge ?? 0) +
    (listing.other_fees ?? 0)
  )
}

function areaFromAddress(address: string) {
  const parts = address.split(',').map((part) => part.trim()).filter(Boolean)
  return parts.slice(0, 2).join(', ') || address
}

function bedroomsLabel(type: string) {
  if (type === 'single_room' || type === 'shared_room') return '1 room'
  if (type === 'self_contain') return 'Studio'
  if (type === 'mini_flat') return '1 bed'
  return 'Multi-room'
}

function freshnessLabel(value?: string) {
  if (!value) return 'Availability not confirmed'
  const days = Math.floor((Date.now() - new Date(value).getTime()) / 86400000)
  if (days <= 0) return 'Confirmed today'
  if (days === 1) return 'Confirmed yesterday'
  if (days <= 7) return `Confirmed ${days} days ago`
  return `Last confirmed ${days} days ago`
}

function proofScore(listing: ListingData) {
  return listing.proof_rank?.score ?? listing.trust_summary?.trust_score ?? listing.landlord_id?.trust_summary?.trust_score ?? 0
}

function phoneLinks(phone?: string, title?: string) {
  const digits = phone?.replace(/\D/g, '') ?? ''
  if (!digits) return { whatsappHref: '', callHref: '' }
  const normalized = digits.startsWith('0') ? `234${digits.slice(1)}` : digits
  return {
    whatsappHref: `https://wa.me/${normalized}?text=${encodeURIComponent(`Hi, I saw ${title ?? 'this listing'} on Spacia and I want to ask about it.`)}`,
    callHref: `tel:${phone}`,
  }
}

function CardSkeleton() {
  return (
    <div className="h-64 animate-pulse rounded-lg border border-zinc-800 bg-zinc-900" />
  )
}

function ListingsContent() {
  const router = useRouter()
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const initialSearch = searchParams.get('search') ?? ''
  const initialUniversity = searchParams.get('university') ?? ''

  const [savedIds, setSavedIds] = useState<string[]>([])
  const [savingId, setSavingId] = useState('')
  const [listings, setListings] = useState<ListingData[]>([])
  const [selectedListingId, setSelectedListingId] = useState('')
  const [activePhoto, setActivePhoto] = useState(0)
  const [mediaMode, setMediaMode] = useState<MediaMode>('photos')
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
      setSelectedListingId((current) => (
        current && data.listings.some((listing) => listing._id === current)
          ? current
          : data.listings[0]?._id ?? ''
      ))
    } catch {
      setListings([])
      setTotal(0)
      setPages(1)
      setSelectedListingId('')
    } finally {
      setLoading(false)
    }
  }, [sort, page, debouncedSearch, debouncedFilters])

  useEffect(() => { fetchListings() }, [fetchListings])

  useEffect(() => {
    if (!user) return
    api.saved.getIds().then(({ ids }) => setSavedIds(ids)).catch(() => {})
  }, [user])

  useEffect(() => {
    setActivePhoto(0)
    setMediaMode('photos')
  }, [selectedListingId])

  function clearFilters() {
    setFilters(DEFAULT_FILTERS)
    setDebouncedFilters(DEFAULT_FILTERS)
    setPage(1)
  }

  function patchFilters(next: Partial<Filters>) {
    handleFilterChange({ ...filters, ...next })
  }

  async function toggleSave(listingId: string) {
    if (!user) {
      router.push('/login')
      return
    }
    if (user.role !== 'student' || savingId) return
    setSavingId(listingId)
    try {
      const { saved } = await api.saved.toggle(listingId)
      setSavedIds((current) => saved
        ? [...new Set([...current, listingId])]
        : current.filter((id) => id !== listingId)
      )
    } catch {
    } finally {
      setSavingId('')
    }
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

  const selectedListing = listings.find((listing) => listing._id === selectedListingId) ?? listings[0]

  return (
    <div className="min-h-screen bg-zinc-950 pb-24 text-white lg:pb-0">
      <section className="border-b border-zinc-800 bg-zinc-950">
        <div className="mx-auto max-w-[1600px] px-4 py-4 sm:px-6 lg:px-8">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase text-indigo-300">Spacia browse</p>
              <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">Inspect rooms before you choose one</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-500">
                Search listings, keep one active in the media stage, then compare photos, route, cost, proof, and lister trust without losing your place.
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

          <div className="mt-4 grid gap-2 lg:grid-cols-[minmax(0,1fr)_170px_210px_160px]">
            <label className="flex h-11 min-w-0 items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-900 px-4 transition-colors focus-within:border-indigo-500/60">
              <Search className="h-4 w-4 shrink-0 text-zinc-600" />
              <input
                type="text"
                placeholder="Search school, area, room type, or gate"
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
              className="h-11 rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm text-white outline-none transition-colors focus:border-indigo-500/60"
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
              className="h-11 rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm text-white outline-none transition-colors focus:border-indigo-500/60"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>

            <button
              onClick={() => setShowFilters((current) => !current)}
              className="relative inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm font-semibold text-zinc-300 transition-colors hover:border-zinc-700 hover:text-white"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => patchFilters({ verified_only: !filters.verified_only })}
              className={cx(
                'inline-flex shrink-0 items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold transition-colors',
                filters.verified_only
                  ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-200'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white',
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified
            </button>
            <button
              type="button"
              onClick={() => patchFilters({ direct_owner_only: !filters.direct_owner_only })}
              className={cx(
                'inline-flex shrink-0 items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold transition-colors',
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
                'inline-flex shrink-0 items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold transition-colors',
                filters.max_distance === '10'
                  ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-200'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white',
              )}
            >
              <Home className="h-3.5 w-3.5" />
              Under 10 min
            </button>

            {quickGates.map((gate) => {
              const active = filters.nearest_gate === gate
              return (
                <button
                  key={gate}
                  type="button"
                  onClick={() => patchFilters({ nearest_gate: active ? '' : gate })}
                  className={cx(
                    'inline-flex shrink-0 rounded-md border px-3 py-2 text-xs font-semibold transition-colors',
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
        </div>
      </section>

      <div className="mx-auto max-w-[1600px] px-4 py-4 sm:px-6 lg:px-8">
        <AnimatePresence initial={false}>
          {showFilters && (
            <motion.div
              key="filters"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="mb-4"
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

        {loading ? (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="h-[70svh] min-h-[480px] animate-pulse rounded-lg border border-zinc-800 bg-zinc-900" />
            <CardSkeleton />
          </div>
        ) : !selectedListing ? (
          <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-20 text-center">
            <Sparkles className="mx-auto h-10 w-10 text-zinc-700" />
            <p className="mt-4 text-sm font-semibold text-white">No matching rooms</p>
            <p className="mt-1 text-sm text-zinc-500">Try clearing one filter or searching another campus area.</p>
            <button onClick={clearFilters} className="mt-5 rounded-md bg-white px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-200">
              Clear all filters
            </button>
          </div>
        ) : (
          <>
            <PropertyExperience
              listing={selectedListing}
              activePhoto={activePhoto}
              setActivePhoto={setActivePhoto}
              mediaMode={mediaMode}
              setMediaMode={setMediaMode}
              saved={savedIds.includes(selectedListing._id)}
              saving={savingId === selectedListing._id}
              onSave={() => toggleSave(selectedListing._id)}
            />

            <ListingInformation listing={selectedListing} />

            <section className="mt-5">
              <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">{total} available space{total === 1 ? '' : 's'}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Select a listing below to change the media stage.
                    {activeFilterCount > 0 ? ` ${activeFilterCount} active filter${activeFilterCount === 1 ? '' : 's'}.` : ''}
                  </p>
                </div>
                {activeFilterCount > 0 && (
                  <button onClick={clearFilters} className="inline-flex w-fit items-center justify-center rounded-md border border-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-400 transition-colors hover:border-zinc-700 hover:text-white">
                    Clear filters
                  </button>
                )}
              </div>

              <div className="flex gap-3 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {listings.map((listing) => (
                  <ListingRailCard
                    key={listing._id}
                    listing={listing}
                    active={listing._id === selectedListing._id}
                    saved={savedIds.includes(listing._id)}
                    onSelect={() => setSelectedListingId(listing._id)}
                    onSave={() => toggleSave(listing._id)}
                  />
                ))}
              </div>

              {pages > 1 && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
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
            </section>
          </>
        )}
      </div>
    </div>
  )
}

function PropertyExperience({
  listing,
  activePhoto,
  setActivePhoto,
  mediaMode,
  setMediaMode,
  saved,
  saving,
  onSave,
}: {
  listing: ListingData
  activePhoto: number
  setActivePhoto: (index: number) => void
  mediaMode: MediaMode
  setMediaMode: (mode: MediaMode) => void
  saved: boolean
  saving: boolean
  onSave: () => void
}) {
  const mediaModes = [
    { key: 'photos', label: 'Photos', icon: ImageIcon, available: listing.photos.length > 0 },
    { key: 'video', label: 'Video tour', icon: Video, available: false },
    { key: 'floorplan', label: 'Floor plan', icon: FileText, available: true },
    { key: 'map', label: 'Map', icon: MapPinned, available: true },
    { key: 'walkthrough', label: '3D', icon: Camera, available: Boolean(listing.tour_photos?.length || listing.tour_url || listing.has_360_tour) },
  ] as const
  const phone = listing.landlord_id?.phone
  const { whatsappHref, callHref } = phoneLinks(phone, listing.title)
  const currentRoom = ROOM_STOPS[activePhoto % ROOM_STOPS.length]
  const selectedImage = listing.photos[activePhoto] ?? listing.photos[0]

  return (
    <section className="grid gap-4 lg:min-h-[calc(100svh-100px)] lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      <motion.div
        layout
        className="relative overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 lg:sticky lg:top-5"
      >
        <div className="absolute left-3 right-3 top-3 z-20 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1 overflow-x-auto rounded-md border border-white/10 bg-zinc-950/80 p-1 backdrop-blur [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {mediaModes.map(({ key, label, icon: Icon, available }) => (
              <button
                key={key}
                type="button"
                onClick={() => setMediaMode(key)}
                className={cx(
                  'inline-flex shrink-0 items-center gap-1.5 rounded px-3 py-2 text-xs font-semibold transition-colors',
                  mediaMode === key
                    ? 'bg-white text-zinc-950'
                    : available
                    ? 'text-zinc-300 hover:bg-white/10 hover:text-white'
                    : 'text-zinc-600 hover:bg-white/5',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
          <span className="rounded-md border border-white/10 bg-zinc-950/80 px-3 py-2 text-xs font-semibold text-zinc-300 backdrop-blur">
            {listing.photos.length ? `${activePhoto + 1} / ${listing.photos.length}` : 'No photos'}
          </span>
        </div>

        <div className="relative h-[70svh] min-h-[480px] bg-zinc-950 max-lg:h-[66svh] max-lg:min-h-[420px]">
          {mediaMode === 'photos' && selectedImage && (
            <>
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${listing._id}-${activePhoto}`}
                  initial={{ opacity: 0, scale: 1.015 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.99 }}
                  transition={{ duration: 0.32 }}
                  className="absolute inset-0"
                >
                  <Image
                    src={selectedImage}
                    alt={`${listing.title} - ${currentRoom}`}
                    fill
                    priority
                    sizes="(min-width: 1280px) 1100px, 100vw"
                    className="object-cover"
                  />
                </motion.div>
              </AnimatePresence>
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/85" />
              {listing.photos.length > 1 && (
                <div className="pointer-events-none absolute right-6 top-1/2 hidden w-40 -translate-y-1/2 flex-col gap-3 xl:flex" style={{ perspective: 900 }}>
                  {[1, 2, 3].map((offset) => {
                    const previewIndex = (activePhoto + offset) % listing.photos.length
                    return (
                      <div
                        key={`${listing._id}-${previewIndex}-${offset}`}
                        className="relative h-24 overflow-hidden rounded-md border border-white/15 bg-zinc-900 shadow-2xl shadow-black/40"
                        style={{ transform: `rotateY(-${offset * 7}deg) translateX(${offset * 8}px)` }}
                      >
                        <Image src={listing.photos[previewIndex]} alt="" fill sizes="160px" className="object-cover opacity-80" />
                      </div>
                    )
                  })}
                </div>
              )}
            </>
          )}

          {mediaMode === 'photos' && !selectedImage && (
            <div className="flex h-full items-center justify-center text-sm text-zinc-600">No photos uploaded yet</div>
          )}

          {mediaMode === 'video' && (
            <StageEmpty icon={Video} title="Video tour not uploaded yet" body="When agents add walkthrough clips, students can preview motion before opening a conversation." />
          )}

          {mediaMode === 'floorplan' && (
            <div className="flex h-full items-center justify-center p-6">
              <div className="grid aspect-[4/3] w-full max-w-2xl grid-cols-5 grid-rows-4 gap-2 rounded-lg border border-zinc-700 bg-zinc-950 p-3">
                <div className="col-span-3 row-span-2 rounded-md border border-indigo-500/25 bg-indigo-500/10 p-3 text-xs font-semibold text-indigo-200">Room</div>
                <div className="col-span-2 row-span-2 rounded-md border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-200">Kitchen</div>
                <div className="col-span-2 rounded-md border border-amber-500/25 bg-amber-500/10 p-3 text-xs font-semibold text-amber-200">Bath</div>
                <div className="col-span-3 rounded-md border border-zinc-700 bg-zinc-900 p-3 text-xs font-semibold text-zinc-300">Entrance</div>
                <div className="col-span-5 rounded-md border border-zinc-700 bg-zinc-900 p-3 text-xs font-semibold text-zinc-300">Compound / surroundings</div>
              </div>
            </div>
          )}

          {mediaMode === 'map' && (
            <div className="flex h-full items-center justify-center p-6">
              <div className="w-full max-w-2xl rounded-lg border border-zinc-800 bg-zinc-950 p-5">
                <MapPinned className="h-8 w-8 text-indigo-300" />
                <p className="mt-4 text-xl font-semibold text-white">{listing.nearest_gate || listing.nearest_university}</p>
                <p className="mt-2 text-sm leading-6 text-zinc-400">{listing.address}</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <MiniFact label="Campus walk" value={`${listing.distance_minutes} mins`} />
                  <MiniFact label="Transport" value={listing.transport_cost ? money(listing.transport_cost) : 'Not listed'} />
                  <MiniFact label="Area" value={areaFromAddress(listing.address)} />
                </div>
              </div>
            </div>
          )}

          {mediaMode === 'walkthrough' && (
            <StageEmpty
              icon={Camera}
              title={listing.tour_photos?.length || listing.tour_url || listing.has_360_tour ? '3D walkthrough available' : 'No 3D walkthrough yet'}
              body={listing.tour_photos?.length || listing.tour_url || listing.has_360_tour
                ? 'Open the listing to inspect the uploaded 360 or external tour before booking.'
                : 'Agents can add 360 photos or a Matterport-style link later.'}
              href={`/listings/${listing._id}`}
              cta="Open walkthrough"
            />
          )}
        </div>

        <div className="absolute bottom-0 left-0 right-0 z-20 p-4">
          <div className="mb-3 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-200">Room-by-room</p>
            <h2 className="mt-1 text-2xl font-bold text-white">{currentRoom}</h2>
            <p className="mt-1 text-sm text-zinc-300">{listing.route_note || `${listing.distance_minutes} min walk from ${listing.nearest_university}.`}</p>
          </div>
          {listing.photos.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {listing.photos.map((url, index) => (
                <button
                  key={`${url}-${index}`}
                  type="button"
                  onClick={() => { setActivePhoto(index); setMediaMode('photos') }}
                  className={cx(
                    'relative h-16 w-24 shrink-0 overflow-hidden rounded-md border transition-colors',
                    index === activePhoto ? 'border-white' : 'border-white/15 hover:border-white/50',
                  )}
                >
                  <Image src={url} alt="" fill sizes="96px" className="object-cover" />
                  <span className="absolute inset-x-0 bottom-0 bg-black/65 px-1.5 py-1 text-left text-[10px] font-semibold text-white">
                    {ROOM_STOPS[index % ROOM_STOPS.length]}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      <aside className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 shadow-2xl shadow-black/20 lg:sticky lg:top-5 lg:max-h-[calc(100svh-40px)] lg:overflow-y-auto">
        <div className="mb-4 flex flex-wrap gap-2">
          {listing.landlord_id?.verification_status === 'verified' && (
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-1 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-md border border-indigo-500/25 bg-indigo-500/10 px-2 py-1 text-xs font-semibold text-indigo-200">
            <BadgeCheck className="h-3.5 w-3.5" />
            {proofScore(listing)}% trust
          </span>
          {(listing.agency_fee ?? 0) === 0 && (
            <span className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-1 text-xs font-semibold text-emerald-300">No agency fee</span>
          )}
        </div>

        <h2 className="text-2xl font-bold leading-tight text-white">{listing.title}</h2>
        <p className="mt-2 flex items-start gap-2 text-sm leading-6 text-zinc-400">
          <MapPin className="mt-1 h-4 w-4 shrink-0 text-zinc-500" />
          {listing.address}
        </p>

        <div className="mt-5 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
          <p className="text-xs font-medium text-zinc-500">Annual rent</p>
          <p className="mt-1 text-3xl font-bold text-white">{money(listing.price_per_year)}</p>
          <p className="mt-2 text-sm font-semibold text-emerald-300">{money(totalMoveInCost(listing))} total move-in</p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <MiniFact icon={BedDouble} label="Bedrooms" value={bedroomsLabel(listing.property_type)} />
          <MiniFact icon={Bath} label="Bathroom" value={listing.bathroom_type === 'private' ? 'Private bath' : listing.bathroom_type === 'shared' ? 'Shared bath' : 'Not listed'} />
          <MiniFact icon={Ruler} label="Floor area" value="Not listed" />
          <MiniFact icon={Clock} label="Campus" value={`${listing.distance_minutes} min`} />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <Link
            href={`/listings/${listing._id}`}
            className="col-span-2 inline-flex items-center justify-center gap-2 rounded-md bg-white px-4 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-200"
          >
            <CalendarDays className="h-4 w-4" />
            Schedule viewing
          </Link>
          {whatsappHref ? (
            <a href={whatsappHref} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5 text-sm font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/15">
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </a>
          ) : (
            <button type="button" disabled className="inline-flex items-center justify-center gap-2 rounded-md border border-zinc-800 px-3 py-2.5 text-sm font-semibold text-zinc-600">
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </button>
          )}
          {callHref ? (
            <a href={callHref} className="inline-flex items-center justify-center gap-2 rounded-md border border-zinc-700 px-3 py-2.5 text-sm font-semibold text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white">
              <Phone className="h-4 w-4" />
              Call
            </a>
          ) : (
            <button type="button" disabled className="inline-flex items-center justify-center gap-2 rounded-md border border-zinc-800 px-3 py-2.5 text-sm font-semibold text-zinc-600">
              <Phone className="h-4 w-4" />
              Call
            </button>
          )}
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="col-span-2 inline-flex items-center justify-center gap-2 rounded-md border border-zinc-700 px-4 py-2.5 text-sm font-semibold text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Bookmark className={cx('h-4 w-4', saved && 'fill-indigo-300 text-indigo-300')} />
            {saved ? 'Saved listing' : 'Save listing'}
          </button>
        </div>

        <div className="mt-4 rounded-md border border-amber-500/20 bg-amber-500/5 px-3 py-2">
          <p className="text-xs font-semibold text-amber-200">Safety check</p>
          <p className="mt-1 text-[11px] leading-4 text-amber-100/70">
            Confirm the exact room, lister identity, and total move-in cost before paying anyone.
          </p>
        </div>
      </aside>
    </section>
  )
}

function ListingInformation({ listing }: { listing: ListingData }) {
  const trust = listing.landlord_id?.trust_summary ?? listing.trust_summary

  return (
    <section className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_0.9fr] xl:grid-cols-[1.1fr_0.8fr_0.8fr]">
      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
        <h2 className="text-sm font-semibold text-white">Description</h2>
        <p className="mt-3 text-sm leading-7 text-zinc-400">
          {TYPE_LABELS[listing.property_type] ?? listing.property_type} near {listing.nearest_university}, with {listing.bathroom_type === 'private' ? 'private bathroom' : listing.bathroom_type === 'shared' ? 'shared bathroom' : 'bathroom details pending'}, {(listing.furnishing ?? 'not listed').replace('_', ' ')} furnishing, and {listing.rooms_available ?? 1} room{(listing.rooms_available ?? 1) === 1 ? '' : 's'} available.
        </p>
      </div>

      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
        <h2 className="text-sm font-semibold text-white">Amenities</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {(listing.amenities?.length ? listing.amenities : ['Amenities not listed']).map((amenity) => (
            <span key={amenity} className="rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-semibold text-zinc-300">
              {amenity}
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
        <h2 className="text-sm font-semibold text-white">Neighbourhood</h2>
        <div className="mt-3 space-y-2 text-sm text-zinc-400">
          <p>{listing.nearest_gate || listing.nearest_university}</p>
          <p>{freshnessLabel(listing.availability_confirmed_at)}</p>
          <p>{listing.transport_cost ? `${money(listing.transport_cost)} transport` : 'Transport cost not listed'}</p>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
        <h2 className="text-sm font-semibold text-white">Documents</h2>
        <div className="mt-3 grid gap-2 text-xs">
          {[
            ['Photo proof', listing.photos.length > 0],
            ['Room proof', Boolean(listing.room_proof && Object.values(listing.room_proof).some(Boolean))],
            ['Proof verified', Boolean(listing.proof_verified)],
            ['3D/360 media', Boolean(listing.tour_photos?.length || listing.tour_url || listing.has_360_tour)],
          ].map(([label, passed]) => (
            <div key={String(label)} className={cx(
              'flex items-center justify-between rounded-md border px-3 py-2',
              passed ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-300' : 'border-zinc-800 bg-zinc-950 text-zinc-500',
            )}>
              <span>{label}</span>
              <span>{passed ? 'Ready' : 'Missing'}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-5 lg:col-span-1 xl:col-span-2">
        <h2 className="text-sm font-semibold text-white">Agent profile</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-4">
          <MiniFact label="Verification" value={listing.landlord_id?.verification_status ?? 'unverified'} />
          <MiniFact label="Rating" value={trust?.rating ? `${trust.rating}/5` : 'No rating'} />
          <MiniFact label="Open reports" value={String(trust?.unresolved_reports ?? 0)} />
          <MiniFact label="Trust score" value={`${trust?.trust_score ?? proofScore(listing)}%`} />
        </div>
      </div>
    </section>
  )
}

function ListingRailCard({
  listing,
  active,
  saved,
  onSelect,
  onSave,
}: {
  listing: ListingData
  active: boolean
  saved: boolean
  onSelect: () => void
  onSave: () => void
}) {
  return (
    <article className={cx(
      'w-[280px] shrink-0 overflow-hidden rounded-lg border bg-zinc-900 transition-colors',
      active ? 'border-indigo-500/60' : 'border-zinc-800 hover:border-zinc-700',
    )}>
      <button type="button" onClick={onSelect} className="block w-full text-left">
        <div className="relative h-36 bg-zinc-800">
          {listing.photos?.[0] ? (
            <Image src={listing.photos[0]} alt={listing.title} fill sizes="280px" className="object-cover" />
          ) : (
            <div className="h-full w-full bg-zinc-800" />
          )}
          <span className="absolute left-3 top-3 rounded-md border border-white/15 bg-zinc-950/80 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur">
            {proofScore(listing)}% trust
          </span>
        </div>
        <div className="p-3">
          <p className="text-xs font-medium text-zinc-500">{TYPE_LABELS[listing.property_type] ?? listing.property_type}</p>
          <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-5 text-white">{listing.title}</h3>
          <div className="mt-2 flex items-center gap-2 text-xs text-zinc-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{areaFromAddress(listing.address)}</span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-white">{money(listing.price_per_year)}</p>
              <p className="text-[11px] text-emerald-300">{money(totalMoveInCost(listing))} move-in</p>
            </div>
            <p className="shrink-0 text-xs text-zinc-500">{listing.distance_minutes} min</p>
          </div>
        </div>
      </button>
      <div className="grid grid-cols-2 border-t border-zinc-800">
        <button
          type="button"
          onClick={onSave}
          className="inline-flex items-center justify-center gap-1 border-r border-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-400 transition-colors hover:text-white"
        >
          <Bookmark className={cx('h-3.5 w-3.5', saved && 'fill-indigo-300 text-indigo-300')} />
          {saved ? 'Saved' : 'Save'}
        </button>
        <Link href={`/listings/${listing._id}`} className="inline-flex items-center justify-center px-3 py-2 text-xs font-semibold text-indigo-300 transition-colors hover:text-indigo-200">
          Details
        </Link>
      </div>
    </article>
  )
}

function MiniFact({ icon: Icon, label, value }: { icon?: React.ElementType; label: string; value: string }) {
  return (
    <div className="rounded-md border border-zinc-800 bg-zinc-950 p-3">
      {Icon && <Icon className="h-4 w-4 text-zinc-500" />}
      <p className={cx('text-xs text-zinc-500', Icon && 'mt-2')}>{label}</p>
      <p className="mt-1 text-sm font-semibold capitalize text-white">{value}</p>
    </div>
  )
}

function StageEmpty({
  icon: Icon,
  title,
  body,
  href,
  cta,
}: {
  icon: React.ElementType
  title: string
  body: string
  href?: string
  cta?: string
}) {
  return (
    <div className="flex h-full items-center justify-center px-6 text-center">
      <div className="max-w-sm">
        <Icon className="mx-auto h-10 w-10 text-zinc-700" />
        <p className="mt-4 text-sm font-semibold text-white">{title}</p>
        <p className="mt-2 text-sm leading-6 text-zinc-500">{body}</p>
        {href && cta && (
          <Link href={href} className="mt-5 inline-flex items-center justify-center rounded-md bg-white px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-200">
            {cta}
          </Link>
        )}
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
