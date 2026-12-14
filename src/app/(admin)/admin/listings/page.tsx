'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import AdminFrame, { AdminChips, AdminListHead, AdminSearch, AdminSkeleton } from '@/components/admin/AdminFrame'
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

const STATUS_TONE: Record<string, string> = {
  active: 'ok',
  pending: 'wait',
  rented: 'sig',
  flagged: 'bad',
  expired: '',
}

const STATUSES = ['active', 'pending', 'flagged', 'rented', 'expired']

const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

const FLAGS: [keyof AdminListing, string][] = [
  ['proof_verified', 'Proof'],
  ['visited_by_spacia', 'Visited'],
  ['is_demo', 'Demo'],
  ['suspicious', 'Risk'],
]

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
    <AdminFrame
      title="Listings"
      description={<><b>{total.toLocaleString('en-NG')}</b> listing{total === 1 ? '' : 's'}{statusFilter ? ` marked ${statusFilter}` : ''}. Set status, mark proof and visits, or run AI proof.</>}
    >
      <div className="ad-tools">
        <AdminSearch value={search} onChange={setSearch} placeholder="Search title, university or landlord" />
        <AdminChips
          label="Filter by status"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[{ value: '', label: 'All' }, ...STATUSES.map((s) => ({ value: s, label: s }))]}
        />
      </div>

      <AdminListHead label={loading ? 'Loading' : `${filtered.length} shown`} right={<span>Status · trust</span>} />
      {loading ? (
        <AdminSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <p className="db-empty">No listings match.</p>
      ) : (
        filtered.map((listing) => {
          const busy = updatingId === listing._id
          const ai = listing.ai_proof?.status && listing.ai_proof.status !== 'not_run' ? listing.ai_proof : null
          return (
            <div key={listing._id} className="ad-row">
              <div className="ad-row-main">
                <div className="ad-row-t">
                  <b>{listing.title}</b>
                  <span className="ad-tags">
                    <span className={`db-tag ${STATUS_TONE[listing.status] ?? ''}`}>{listing.status}</span>
                    {listing.proof_verified && <span className="db-tag ok">Proof verified</span>}
                    {listing.visited_by_spacia && <span className="db-tag ok">Visited</span>}
                    {listing.is_demo && <span className="db-tag wait">Demo</span>}
                    {listing.suspicious && <span className="db-tag bad">Suspicious</span>}
                    {ai && (
                      <span className={`db-tag ${ai.status === 'pass' ? 'ok' : ai.status === 'fail' ? 'bad' : 'wait'}`} title={ai.summary}>
                        AI {ai.score}
                      </span>
                    )}
                  </span>
                </div>
                <span className="ad-row-s">
                  {TYPE_LABELS[listing.property_type] ?? listing.property_type} · {listing.nearest_university} · ₦{listing.price_per_year.toLocaleString('en-NG')}/yr · {listing.views} views
                </span>
                {listing.landlord_id && (
                  <span className="ad-row-s">
                    {listing.landlord_id.full_name} · {listing.landlord_id.email}
                  </span>
                )}
              </div>
              <div className="ad-row-side">
                <select
                  aria-label="Listing status"
                  className="ad-select"
                  value={listing.status}
                  disabled={busy}
                  onChange={(e) => setListingStatus(listing._id, e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                  ))}
                </select>
                {FLAGS.map(([key, label]) => {
                  const active = Boolean(listing[key])
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateTrustFlags(listing._id, { [key]: !active })}
                      disabled={busy}
                      className={`ad-toggle ${active ? 'on' : ''} ${key === 'suspicious' ? 'bad' : ''}`}
                    >
                      {label}
                    </button>
                  )
                })}
                <button type="button" onClick={() => runAiProof(listing._id)} disabled={busy} className="ad-toggle sig">
                  {busy ? '…' : 'AI proof'}
                </button>
                <Link href={`/listings/${listing._id}`} target="_blank" className="ad-open" aria-label={`Open ${listing.title}`}>
                  <ExternalLink />
                </Link>
              </div>
            </div>
          )
        })
      )}
    </AdminFrame>
  )
}

export default function AdminListingsPage() {
  return (
    <RequireAuth role="admin">
      <AdminListingsContent />
    </RequireAuth>
  )
}
