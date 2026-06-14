'use client'

import { useEffect, useState } from 'react'
import { KeyRound, CheckCircle, RotateCcw, Clock, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import RequireAuth from '@/components/auth/RequireAuth'
import { api } from '@/lib/api'

interface Reservation {
  _id: string
  status: 'pending' | 'held' | 'released' | 'refunded' | 'cancelled'
  deposit_amount: number
  platform_fee: number
  landlord_amount: number
  createdAt: string
  listing_id: { _id: string; title: string; address: string; photos?: string[]; price_per_year?: number } | null
}

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  held: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20',
  released: 'bg-green-500/10 text-green-400 border-green-500/20',
  refunded: 'bg-zinc-700 text-zinc-300 border-zinc-600',
  cancelled: 'bg-zinc-700 text-zinc-400 border-zinc-600',
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Awaiting payment',
  held: 'Deposit held',
  released: 'Released to landlord',
  refunded: 'Refunded',
  cancelled: 'Cancelled',
}

function naira(n: number) {
  return `₦${(n || 0).toLocaleString('en-NG')}`
}

function SecuredContent() {
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.reservations.mine()
      .then((data) => setReservations(data as Reservation[]))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function confirmMoveIn(id: string) {
    if (!window.confirm('Confirm you have moved in? This releases your deposit to the landlord and cannot be undone.')) return
    setError('')
    setUpdating(id)
    try {
      const res = await api.reservations.confirm(id) as { reservation: Reservation }
      setReservations((prev) => prev.map((r) => r._id === id ? res.reservation : r))
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not confirm move-in')
    } finally {
      setUpdating(null)
    }
  }

  async function requestRefund(id: string) {
    if (!window.confirm('Request a refund of your deposit? Use this if the listing was fake or the landlord did not show up.')) return
    setError('')
    setUpdating(id)
    try {
      const res = await api.reservations.refund(id) as { reservation: Reservation }
      setReservations((prev) => prev.map((r) => r._id === id ? res.reservation : r))
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not request refund')
    } finally {
      setUpdating(null)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center">
            <KeyRound className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Secured spaces</h1>
            <p className="text-zinc-400 text-sm mt-0.5">Spaces you locked with a deposit, held safely until you move in.</p>
          </div>
        </div>

        {error && <p className="mb-4 text-sm text-red-400">{error}</p>}

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => <div key={i} className="h-32 bg-zinc-900 rounded-2xl animate-pulse" />)}
          </div>
        ) : reservations.length === 0 ? (
          <div className="text-center py-24 bg-zinc-900 border border-zinc-800 rounded-2xl">
            <KeyRound className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
            <p className="text-zinc-400 font-medium mb-1">No secured spaces yet</p>
            <p className="text-zinc-500 text-sm">Use &ldquo;Secure this space&rdquo; on any listing to lock a room with a refundable deposit.</p>
            <Link href="/listings" className="inline-block mt-4 text-sm text-indigo-400 hover:text-indigo-300">
              Browse listings
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {reservations.map((r) => (
              <div key={r._id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="min-w-0 flex-1">
                    {r.listing_id ? (
                      <Link href={`/listings/${r.listing_id._id}`} className="font-medium text-white hover:text-indigo-300 transition-colors truncate block">
                        {r.listing_id.title}
                      </Link>
                    ) : (
                      <p className="font-medium text-zinc-400">Listing removed</p>
                    )}
                    {r.listing_id?.address && <p className="text-xs text-zinc-500 mt-0.5">{r.listing_id.address}</p>}
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full border font-medium shrink-0 ${STATUS_STYLES[r.status]}`}>
                    {STATUS_LABELS[r.status] ?? r.status}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2">
                    <p className="text-[11px] text-zinc-500">Deposit held</p>
                    <p className="text-sm font-semibold text-white">{naira(r.deposit_amount)}</p>
                  </div>
                  <div className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2">
                    <p className="text-[11px] text-zinc-500">Counts toward rent</p>
                    <p className="text-sm font-semibold text-emerald-300">{naira(r.deposit_amount)}</p>
                  </div>
                  <div className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2">
                    <p className="text-[11px] text-zinc-500">Secured</p>
                    <p className="text-sm font-semibold text-white">{new Date(r.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}</p>
                  </div>
                </div>

                {r.status === 'held' ? (
                  <>
                    <div className="mb-3 flex items-start gap-2 rounded-xl border border-indigo-500/20 bg-indigo-500/5 px-3 py-2">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-300" />
                      <p className="text-xs leading-5 text-zinc-400">
                        Your deposit is held by Spacia. Confirm move-in only after you have the keys — that releases it to the landlord. If the place was fake or they never showed, request a refund instead.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => requestRefund(r._id)}
                        disabled={updating === r._id}
                        className="flex-1 flex items-center justify-center gap-1.5 border border-red-500/40 text-red-400 py-2 rounded-xl text-sm hover:bg-red-500/10 transition-colors disabled:opacity-50"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Request refund
                      </button>
                      <button
                        onClick={() => confirmMoveIn(r._id)}
                        disabled={updating === r._id}
                        className="flex-1 flex items-center justify-center gap-1.5 bg-green-600 text-white py-2 rounded-xl text-sm font-medium hover:bg-green-500 transition-colors disabled:opacity-50"
                      >
                        <CheckCircle className="w-4 h-4" />
                        {updating === r._id ? 'Working…' : 'Confirm move-in'}
                      </button>
                    </div>
                  </>
                ) : r.status === 'released' ? (
                  <p className="flex items-center gap-1.5 text-sm text-green-400"><CheckCircle className="w-4 h-4" />Moved in — deposit released to the landlord.</p>
                ) : r.status === 'refunded' || r.status === 'cancelled' ? (
                  <p className="flex items-center gap-1.5 text-sm text-zinc-400"><RotateCcw className="w-4 h-4" />Deposit refunded to you.</p>
                ) : (
                  <p className="flex items-center gap-1.5 text-sm text-amber-400"><Clock className="w-4 h-4" />Waiting for your deposit payment to complete.</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function SecuredPage() {
  return (
    <RequireAuth>
      <SecuredContent />
    </RequireAuth>
  )
}
