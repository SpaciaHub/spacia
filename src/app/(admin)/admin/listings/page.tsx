'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { BadgeCheck, Bot, ChevronLeft, Home, ExternalLink, Search } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import { API_BASE_URL } from '@/lib/api'

interface AdminListing {
  _id: string
  title: string
  property_type: string
  price_per_year: number
  nearest_university: string
  address: string
  status: string
  views: number
  inquiries: number
  landlord_id?: { full_name: string; email: string; verification_status: string }
  createdAt: string
  proof_verified?: boolean
  visited_by_spacia?: boolean
  is_demo?: boolean
  suspicious?: boolean
  ai_proof?: {
    score: number
    status: 'not_run' | 'pass' | 'review' | 'fail'
    provider: 'openai' | 'heuristic'
    summary?: string
  }
}

async function adminRequest(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem('token')
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.message)
  return data
}

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-green-500/20 text-green-400',
  pending: 'bg-amber-500/20 text-amber-400',
  rented: 'bg-blue-500/20 text-blue-400',
  flagged: 'bg-red-500/20 text-red-400',
  expired: 'bg-zinc-700 text-zinc-400',
}

const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

function AdminListingsContent() {
  const [listings, setListings] = useState<AdminListing[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const fetchListings = useCallback(async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams()
      if (statusFilter) qs.set('status', statusFilter)
      // Use the public listings endpoint with no status filter for admin; fetch all
      const data = await adminRequest(`/admin/listings?${qs}`)
      setListings(data.listings ?? data)
      setTotal(data.total ?? (data.listings ?? data).length)
    } catch {} finally { setLoading(false) }
  }, [statusFilter])

  useEffect(() => { fetchListings() }, [fetchListings])

  async function setListingStatus(id: string, status: string) {
    setUpdatingId(id)
    try {
      await adminRequest(`/admin/listings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setListings((prev) => prev.map((l) => l._id === id ? { ...l, status } : l))
    } catch {} finally { setUpdatingId(null) }
  }

  async function updateTrustFlags(id: string, patch: Partial<Pick<AdminListing, 'proof_verified' | 'visited_by_spacia' | 'is_demo' | 'suspicious'>>) {
    setUpdatingId(id)
    try {
      const updated = await adminRequest(`/admin/listings/${id}/proof`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }) as AdminListing
      setListings((prev) => prev.map((l) => l._id === id ? { ...l, ...updated } : l))
    } catch {} finally { setUpdatingId(null) }
  }

  async function runAiProof(id: string) {
    setUpdatingId(id)
    try {
      const updated = await adminRequest(`/admin/listings/${id}/analyze-proof`, { method: 'POST' }) as AdminListing
      setListings((prev) => prev.map((l) => l._id === id ? { ...l, ...updated } : l))
    } catch {} finally { setUpdatingId(null) }
  }

  const filtered = search
    ? listings.filter((l) =>
        l.title.toLowerCase().includes(search.toLowerCase()) ||
        l.nearest_university.toLowerCase().includes(search.toLowerCase()) ||
        l.landlord_id?.full_name.toLowerCase().includes(search.toLowerCase())
      )
    : listings

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <Link href="/admin" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white mb-6 w-fit transition-colors">
          <ChevronLeft className="w-4 h-4" />
          Admin dashboard
        </Link>

        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center">
            <Home className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">All listings</h1>
            <p className="text-zinc-400 text-sm mt-0.5">{total} total</p>
          </div>
        </div>

        <div className="flex gap-3 mb-6">
          <div className="flex-1 flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5">
            <Search className="w-4 h-4 text-zinc-500 shrink-0" />
            <input
              type="text"
              placeholder="Search by title, university, or landlord…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 bg-transparent outline-none text-sm text-white placeholder-zinc-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-zinc-300 outline-none"
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="flagged">Flagged</option>
            <option value="rented">Rented</option>
            <option value="expired">Expired</option>
          </select>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3">
              {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-16 bg-zinc-800 rounded-xl animate-pulse" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-zinc-500 text-sm">No listings found</div>
          ) : (
            <div className="divide-y divide-zinc-800">
              {filtered.map((listing) => (
                <div key={listing._id} className="px-6 py-4 flex items-center gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="font-medium text-white text-sm truncate">{listing.title}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${STATUS_STYLES[listing.status] ?? 'bg-zinc-700 text-zinc-400'}`}>
                        {listing.status}
                      </span>
                      {listing.proof_verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-300">
                          <BadgeCheck className="h-3 w-3" />
                          proof verified
                        </span>
                      )}
                      {listing.visited_by_spacia && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-300">
                          visited
                        </span>
                      )}
                      {listing.is_demo && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-300">
                          demo
                        </span>
                      )}
                      {listing.suspicious && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2 py-0.5 text-xs font-medium text-red-300">
                          suspicious
                        </span>
                      )}
                      {listing.ai_proof?.status && listing.ai_proof.status !== 'not_run' && (
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                          listing.ai_proof.status === 'pass'
                            ? 'bg-emerald-500/10 text-emerald-300'
                            : listing.ai_proof.status === 'fail'
                            ? 'bg-red-500/10 text-red-300'
                            : 'bg-amber-500/10 text-amber-300'
                        }`}>
                          <Bot className="h-3 w-3" />
                          AI {listing.ai_proof.score}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-500">
                      {TYPE_LABELS[listing.property_type]} · {listing.nearest_university} · ₦{listing.price_per_year.toLocaleString('en-NG')}/yr
                    </p>
                    {listing.landlord_id && (
                      <p className="text-xs text-zinc-600 mt-0.5">
                        {listing.landlord_id.full_name} · {listing.landlord_id.email}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-xs text-zinc-500">
                    <span>{listing.views} views</span>
                    <select
                      value={listing.status}
                      disabled={updatingId === listing._id}
                      onChange={(e) => setListingStatus(listing._id, e.target.value)}
                      className="bg-zinc-800 border border-zinc-700 rounded-lg px-2 py-1 text-xs text-zinc-300 outline-none disabled:opacity-50"
                    >
                      <option value="active">Active</option>
                      <option value="pending">Pending</option>
                      <option value="flagged">Flagged</option>
                      <option value="rented">Rented</option>
                      <option value="expired">Expired</option>
                    </select>
                    {[
                      ['proof_verified', 'Proof'],
                      ['visited_by_spacia', 'Visited'],
                      ['is_demo', 'Demo'],
                      ['suspicious', 'Risk'],
                    ].map(([key, label]) => {
                      const active = Boolean(listing[key as keyof AdminListing])
                      const danger = key === 'suspicious'
                      return (
                        <button
                          key={key}
                          onClick={() => updateTrustFlags(listing._id, { [key]: !active })}
                          disabled={updatingId === listing._id}
                          className={`rounded-lg border px-2 py-1 text-xs transition-colors disabled:opacity-50 ${
                            active
                              ? danger ? 'border-red-500/40 text-red-300 hover:bg-red-500/10' : 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10'
                              : 'border-zinc-700 text-zinc-400 hover:bg-zinc-800'
                          }`}
                        >
                          {label}
                        </button>
                      )
                    })}
                    <button
                      onClick={() => runAiProof(listing._id)}
                      disabled={updatingId === listing._id}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/40 px-2 py-1 text-xs text-indigo-300 transition-colors hover:bg-indigo-500/10 disabled:opacity-50"
                    >
                      <Bot className="h-3 w-3" />
                      AI Proof
                    </button>
                    <Link
                      href={`/listings/${listing._id}`}
                      target="_blank"
                      className="text-indigo-400 hover:text-indigo-300"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function AdminListingsPage() {
  return (
    <RequireAuth role="admin">
      <AdminListingsContent />
    </RequireAuth>
  )
}
