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
      <div className="max-w-4xl mx-auto px-6 py-8">
        <Link href="/dashboard" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white mb-6 w-fit transition-colors">
          <ChevronLeft className="w-4 h-4" />
          Dashboard
        </Link>

        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">My listings</h1>
            <p className="text-zinc-400 text-sm mt-1">{listings.length} total</p>
          </div>
          <Link
            href="/dashboard/listings/new"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 sm:w-auto"
          >
            <Plus className="w-4 h-4" />
            New listing
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => <div key={i} className="h-20 bg-zinc-900 rounded-2xl animate-pulse" />)}
          </div>
        ) : listings.length === 0 ? (
          <div className="text-center py-24 bg-zinc-900 border border-zinc-800 rounded-2xl">
            <div className="w-16 h-16 bg-zinc-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Plus className="w-8 h-8 text-zinc-600" />
            </div>
            <p className="text-zinc-400 font-medium mb-1">No listings yet</p>
            <p className="text-zinc-500 text-sm mb-6">Create your first listing to start getting inquiries.</p>
            <Link
              href="/dashboard/listings/new"
              className="inline-flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create listing
            </Link>
          </div>
        ) : (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="divide-y divide-zinc-800">
              {listings.map((listing) => (
                <div key={listing._id} className="px-6 py-4 flex items-center gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="font-medium text-white text-sm truncate">{listing.title}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${STATUS_STYLES[listing.status] ?? 'bg-zinc-700 text-zinc-400'}`}>
                        {listing.status}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500">
                      {TYPE_LABELS[listing.property_type]} · ₦{listing.price_per_year.toLocaleString('en-NG')}/yr ·{' '}
                      {formatConfirmedAt(listing.availability_confirmed_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-3 shrink-0 text-xs text-zinc-500">
                    <span className="flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      {listing.views}
                    </span>
                    <span>{listing.inquiries} inquiries</span>
                    <button
                      onClick={() => confirmAvailability(listing._id)}
                      disabled={confirmingId === listing._id}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 px-2 py-1 text-emerald-300 transition-colors hover:bg-emerald-500/10 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {confirmingId === listing._id ? 'Confirming...' : 'Confirm available'}
                    </button>
                    <Link
                      href={`/listings/${listing._id}`}
                      className="text-zinc-400 hover:text-white transition-colors text-xs"
                    >
                      View
                    </Link>
                    <Link
                      href={`/dashboard/listings/${listing._id}/edit`}
                      className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 transition-colors text-xs"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </Link>
                  </div>
                </div>
              ))}
            </div>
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
