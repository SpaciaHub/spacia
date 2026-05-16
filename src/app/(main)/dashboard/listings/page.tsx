'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Plus, ChevronLeft, Eye, Pencil, CheckCircle2 } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import { api } from '@/lib/api'

interface ListingItem {
  _id: string
  title: string
  property_type: string
  price_per_year: number
  status: string
  views: number
  inquiries: number
  createdAt: string
  availability_confirmed_at?: string
}

const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-green-500/20 text-green-400',
  pending: 'bg-amber-500/20 text-amber-400',
  rented: 'bg-blue-500/20 text-blue-400',
  expired: 'bg-zinc-700 text-zinc-400',
  flagged: 'bg-red-500/20 text-red-400',
}

function MyListingsContent() {
  const [now] = useState(() => Date.now())
  const [listings, setListings] = useState<ListingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  useEffect(() => {
    api.listings.getMine()
      .then((data) => setListings(data as ListingItem[]))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function confirmAvailability(id: string) {
    setConfirmingId(id)
    try {
      const updated = await api.listings.confirmAvailability(id) as ListingItem
      setListings((prev) => prev.map((listing) => listing._id === id ? updated : listing))
    } catch {}
    finally { setConfirmingId(null) }
  }

  function formatConfirmedAt(value?: string) {
    if (!value) return 'Not confirmed'
    const days = Math.floor((now - new Date(value).getTime()) / 86400000)
    if (days <= 0) return 'Confirmed today'
    if (days === 1) return 'Confirmed yesterday'
    return `Confirmed ${days} days ago`
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <Link href="/dashboard" className="mb-6 flex w-fit items-center gap-1 text-sm text-zinc-400 transition-colors hover:text-white">
          <ChevronLeft className="h-4 w-4" />
          Dashboard
        </Link>

        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">My listings</h1>
            <p className="mt-1 text-sm text-zinc-400">{listings.length} total</p>
          </div>
          <Link
            href="/dashboard/listings/new"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-indigo-500 sm:w-auto sm:py-2.5"
          >
            <Plus className="h-4 w-4" />
            New listing
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-zinc-900 sm:h-20" />)}
          </div>
        ) : listings.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-20 text-center sm:py-24">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-800">
              <Plus className="h-8 w-8 text-zinc-600" />
            </div>
            <p className="mb-1 font-medium text-zinc-400">No listings yet</p>
            <p className="mb-6 text-sm text-zinc-500">Create your first listing to start getting inquiries.</p>
            <Link
              href="/dashboard/listings/new"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              Create listing
            </Link>
          </div>
        ) : (
          <div className="space-y-3 sm:overflow-hidden sm:rounded-2xl sm:border sm:border-zinc-800 sm:bg-zinc-900 sm:space-y-0 sm:divide-y sm:divide-zinc-800">
            {listings.map((listing) => (
              <div key={listing._id} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 sm:rounded-none sm:border-0 sm:px-6 sm:py-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-start gap-2">
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[listing.status] ?? 'bg-zinc-700 text-zinc-400'}`}>
                        {listing.status}
                      </span>
                      <p className="min-w-0 flex-1 text-sm font-medium leading-5 text-white sm:truncate">{listing.title}</p>
                    </div>

                    <div className="grid gap-2 text-xs text-zinc-500 sm:block">
                      <p>
                        {TYPE_LABELS[listing.property_type] ?? listing.property_type} · NGN {listing.price_per_year.toLocaleString('en-NG')}/yr
                      </p>
                      <p>{formatConfirmedAt(listing.availability_confirmed_at)}</p>
                      <div className="flex flex-wrap items-center gap-3 pt-1 sm:pt-0">
                        <span className="flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" />
                          {listing.views} views
                        </span>
                        <span>{listing.inquiries} inquiries</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:flex-wrap sm:items-center sm:justify-end sm:gap-3">
                    <button
                      onClick={() => confirmAvailability(listing._id)}
                      disabled={confirmingId === listing._id}
                      className="col-span-2 inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-500/30 px-3 py-2 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-500/10 disabled:opacity-50 sm:col-span-1 sm:rounded-lg sm:px-2 sm:py-1"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {confirmingId === listing._id ? 'Confirming...' : 'Confirm available'}
                    </button>
                    <Link
                      href={`/listings/${listing._id}`}
                      className="inline-flex items-center justify-center rounded-xl border border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white sm:border-0 sm:px-0 sm:py-0 sm:text-zinc-400"
                    >
                      View
                    </Link>
                    <Link
                      href={`/dashboard/listings/${listing._id}/edit`}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-indigo-500/20 px-3 py-2 text-xs font-medium text-indigo-300 transition-colors hover:bg-indigo-500/10 sm:border-0 sm:px-0 sm:py-0 sm:text-indigo-400"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function MyListingsPage() {
  return (
    <RequireAuth role="landlord">
      <MyListingsContent />
    </RequireAuth>
  )
}
