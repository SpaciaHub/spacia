'use client'

import { useEffect, useState } from 'react'
import { KeyRound, CheckCircle, RotateCcw, Clock, ShieldCheck, Phone, Mail, Landmark } from 'lucide-react'
import Link from 'next/link'
import RequireAuth from '@/components/auth/RequireAuth'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

interface Reservation {
  _id: string
  status: 'pending' | 'held' | 'released' | 'refunded' | 'cancelled'
  deposit_amount: number
  platform_fee: number
  landlord_amount: number
  payout_status?: 'none' | 'pending' | 'paid' | 'failed'
  refund_status?: 'none' | 'done' | 'failed'
  createdAt: string
  listing_id: { _id: string; title: string; address: string; photos?: string[]; price_per_year?: number } | null
  student_id?: { _id: string; full_name: string; phone?: string; email?: string }
}

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  held: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/20',
  released: 'bg-green-500/10 text-green-400 border-green-500/20',
  refunded: 'bg-zinc-700 text-zinc-300 border-zinc-600',
  cancelled: 'bg-zinc-700 text-zinc-400 border-zinc-600',
}

function naira(n: number) {
  return `₦${(n || 0).toLocaleString('en-NG')}`
}

// Server mutation responses aren't populated — keep the existing student/listing objects
// so the card doesn't lose the name + title after an action.
function mergeReservation(existing: Reservation, updated: Reservation): Reservation {
  return { ...existing, ...updated, listing_id: existing.listing_id, student_id: existing.student_id }
}

// ---------------- Student view ----------------
function StudentView() {
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    api.reservations.mine()
      .then((data) => setReservations(data as Reservation[]))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function confirmMoveIn(id: string) {
    if (!window.confirm('Confirm you have moved in? This releases your deposit to the landlord and cannot be undone.')) return
    setError(''); setNotice(''); setUpdating(id)
    try {
      const res = await api.reservations.confirm(id) as { reservation: Reservation }
      setReservations((prev) => prev.map((r) => r._id === id ? mergeReservation(r, res.reservation) : r))
      setNotice('Move-in confirmed — your deposit was released to the landlord.')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not confirm move-in')
    } finally { setUpdating(null) }
  }

  async function requestRefund(id: string) {
    if (!window.confirm('Request a refund of your deposit? Use this if the listing was fake or the landlord did not show up.')) return
    setError(''); setNotice(''); setUpdating(id)
    try {
      const res = await api.reservations.refund(id) as { reservation: Reservation }
      setReservations((prev) => prev.map((r) => r._id === id ? mergeReservation(r, res.reservation) : r))
      setNotice('Refund requested — your deposit is being returned to your card (allow a few days).')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not request refund')
    } finally { setUpdating(null) }
  }

  async function retryRefund(id: string) {
    setError(''); setNotice(''); setUpdating(id)
    try {
      const res = await api.reservations.retryRefund(id) as { reservation: Reservation; refund_status?: string }
      setReservations((prev) => prev.map((r) => r._id === id ? mergeReservation(r, res.reservation) : r))
      setNotice(res.reservation?.refund_status === 'done' ? 'Refund sent — it will reflect on your card in a few days.' : 'Refund retried.')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not retry refund')
    } finally { setUpdating(null) }
  }

  if (loading) return <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-32 bg-zinc-900 rounded-2xl animate-pulse" />)}</div>
  if (reservations.length === 0) return (
    <div className="text-center py-24 bg-zinc-900 border border-zinc-800 rounded-2xl">
      <KeyRound className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
      <p className="text-zinc-400 font-medium mb-1">No secured spaces yet</p>
      <p className="text-zinc-500 text-sm">Use &ldquo;Secure this space&rdquo; on any listing to lock a room with a refundable deposit.</p>
      <Link href="/listings" className="inline-block mt-4 text-sm text-indigo-400 hover:text-indigo-300">Browse listings</Link>
    </div>
  )

  return (
    <>
      {notice && <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"><CheckCircle className="w-4 h-4 shrink-0" />{notice}</div>}
      {error && <p className="mb-4 text-sm text-red-400">{error}</p>}
      <div className="space-y-3">
        {reservations.map((r) => (
          <div key={r._id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div className="min-w-0 flex-1">
                {r.listing_id ? (
                  <Link href={`/listings/${r.listing_id._id}`} className="font-medium text-white hover:text-indigo-300 transition-colors truncate block">{r.listing_id.title}</Link>
                ) : <p className="font-medium text-zinc-400">Listing removed</p>}
                {r.listing_id?.address && <p className="text-xs text-zinc-500 mt-0.5">{r.listing_id.address}</p>}
              </div>
              <span className={`text-xs px-2.5 py-1 rounded-full border font-medium shrink-0 ${STATUS_STYLES[r.status]}`}>
                {r.status === 'held' ? 'Deposit held' : r.status === 'released' ? 'Released' : r.status === 'refunded' ? 'Refunded' : r.status}
              </span>
            </div>
            <p className="text-sm text-zinc-400 mb-3">Deposit held: <span className="font-semibold text-white">{naira(r.deposit_amount)}</span> · counts toward your rent</p>
            {r.status === 'held' ? (
              <div className="flex gap-2">
                <button onClick={() => requestRefund(r._id)} disabled={updating === r._id} className="flex-1 flex items-center justify-center gap-1.5 border border-red-500/40 text-red-400 py-2 rounded-xl text-sm hover:bg-red-500/10 transition-colors disabled:opacity-50">
                  <RotateCcw className="w-4 h-4" />Request refund
                </button>
                <button onClick={() => confirmMoveIn(r._id)} disabled={updating === r._id} className="flex-1 flex items-center justify-center gap-1.5 bg-green-600 text-white py-2 rounded-xl text-sm font-medium hover:bg-green-500 transition-colors disabled:opacity-50">
                  <CheckCircle className="w-4 h-4" />{updating === r._id ? 'Working…' : 'Confirm move-in'}
                </button>
              </div>
            ) : r.status === 'released' ? (
              <p className="flex items-center gap-1.5 text-sm text-green-400"><CheckCircle className="w-4 h-4" />Moved in — deposit released to the landlord.</p>
            ) : r.refund_status === 'failed' ? (
              <div>
                <p className="flex items-center gap-1.5 text-sm text-amber-300"><RotateCcw className="w-4 h-4" />Refund didn&apos;t go through. Retry it below or contact support.</p>
                <button onClick={() => retryRefund(r._id)} disabled={updating === r._id} className="mt-2 inline-flex items-center gap-1.5 border border-indigo-500/40 text-indigo-300 px-3 py-1.5 rounded-lg text-xs hover:bg-indigo-500/10 transition-colors disabled:opacity-50">
                  <RotateCcw className="w-3.5 h-3.5" />{updating === r._id ? 'Retrying…' : 'Retry refund'}
                </button>
              </div>
            ) : (
              <p className="flex items-center gap-1.5 text-sm text-zinc-400"><RotateCcw className="w-4 h-4" />Deposit refunded to your card (allow a few days).</p>
            )}
          </div>
        ))}
      </div>
    </>
  )
}

// ---------------- Lister view ----------------
function ListerView() {
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    api.reservations.received()
      .then((data) => setReservations(data as Reservation[]))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function cancelAndRefund(id: string) {
    if (!window.confirm('Cancel this secure and refund the student? The room goes back on the market.')) return
    setError(''); setNotice(''); setUpdating(id)
    try {
      const res = await api.reservations.refund(id) as { reservation: Reservation }
      setReservations((prev) => prev.map((r) => r._id === id ? mergeReservation(r, res.reservation) : r))
      setNotice('Secure cancelled — the student was refunded and the room is back on the market.')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not refund')
    } finally { setUpdating(null) }
  }

  async function retryPayout(id: string) {
    setError(''); setNotice(''); setUpdating(id)
    try {
      const res = await api.reservations.retryPayout(id) as { reservation: Reservation; payout_status?: string }
      setReservations((prev) => prev.map((r) => r._id === id ? mergeReservation(r, res.reservation) : r))
      if (res.payout_status === 'paid' || res.reservation?.payout_status === 'paid') {
        setNotice(`Payout sent — ${naira(res.reservation?.landlord_amount ?? 0)} has been released to your bank account.`)
      } else {
        setError('Payout still did not go through. Check that Transfers are enabled on your Paystack account and your balance is funded.')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not retry payout')
    } finally { setUpdating(null) }
  }

  if (loading) return <div className="space-y-3">{[1, 2].map((i) => <div key={i} className="h-36 bg-zinc-900 rounded-2xl animate-pulse" />)}</div>
  if (reservations.length === 0) return (
    <div className="text-center py-24 bg-zinc-900 border border-zinc-800 rounded-2xl">
      <KeyRound className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
      <p className="text-zinc-400 font-medium mb-1">No secured rooms yet</p>
      <p className="text-zinc-500 text-sm">When a student secures one of your rooms with a deposit, they show up here with their contact.</p>
    </div>
  )

  return (
    <div className="space-y-3">
      {notice && <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"><CheckCircle className="w-4 h-4 shrink-0" />{notice}</div>}
      {error && <p className="text-sm text-red-400">{error}</p>}
      {reservations.map((r) => (
        <div key={r._id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div className="min-w-0 flex-1">
              {r.listing_id ? (
                <Link href={`/listings/${r.listing_id._id}`} className="font-medium text-white hover:text-indigo-300 transition-colors truncate block">{r.listing_id.title}</Link>
              ) : <p className="font-medium text-zinc-400">Listing removed</p>}
              {r.listing_id?.address && <p className="text-xs text-zinc-500 mt-0.5">{r.listing_id.address}</p>}
            </div>
            <span className={`text-xs px-2.5 py-1 rounded-full border font-medium shrink-0 ${STATUS_STYLES[r.status]}`}>
              {r.status === 'held' ? 'Awaiting move-in' : r.status === 'released' ? 'Moved in' : r.status === 'refunded' ? 'Refunded' : r.status}
            </span>
          </div>

          {/* Student who secured */}
          {r.student_id && (
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 mb-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-7 h-7 rounded-full bg-indigo-600/30 flex items-center justify-center text-xs font-medium text-indigo-300 shrink-0">
                  {r.student_id.full_name?.[0] ?? 'S'}
                </div>
                <span className="text-sm font-medium text-white">{r.student_id.full_name}</span>
              </div>
              <div className="flex flex-col gap-1 text-xs text-zinc-400">
                {r.student_id.phone && <a href={`tel:${r.student_id.phone}`} className="flex items-center gap-1.5 hover:text-indigo-300"><Phone className="w-3.5 h-3.5" />{r.student_id.phone}</a>}
                {r.student_id.email && <a href={`mailto:${r.student_id.email}`} className="flex items-center gap-1.5 hover:text-indigo-300"><Mail className="w-3.5 h-3.5" />{r.student_id.email}</a>}
              </div>
            </div>
          )}

          {r.status === 'held' ? (
            <>
              <p className="text-sm text-zinc-400 mb-3">
                Deposit secured. <span className="text-white font-medium">{naira(r.landlord_amount)}</span> will be sent to your payout account when the student confirms move-in.
              </p>
              <button onClick={() => cancelAndRefund(r._id)} disabled={updating === r._id} className="inline-flex items-center gap-1.5 border border-red-500/40 text-red-400 px-3 py-1.5 rounded-lg text-xs hover:bg-red-500/10 transition-colors disabled:opacity-50">
                <RotateCcw className="w-3.5 h-3.5" />{updating === r._id ? 'Working…' : 'Cancel & refund student'}
              </button>
            </>
          ) : r.status === 'released' ? (
            <div className="text-sm">
              <p className="flex items-center gap-1.5 text-green-400"><CheckCircle className="w-4 h-4" />Moved in — {naira(r.landlord_amount)} {r.payout_status === 'paid' ? 'sent to your account.' : r.payout_status === 'failed' ? 'payout failed.' : 'pending payout.'}</p>
              {(r.payout_status === 'pending' || r.payout_status === 'failed') && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Link href="/dashboard/payout" className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300"><Landmark className="w-3.5 h-3.5" />Set up / fix payout account</Link>
                  <button onClick={() => retryPayout(r._id)} disabled={updating === r._id} className="inline-flex items-center gap-1.5 border border-indigo-500/40 text-indigo-300 px-3 py-1.5 rounded-lg text-xs hover:bg-indigo-500/10 transition-colors disabled:opacity-50">
                    <RotateCcw className="w-3.5 h-3.5" />{updating === r._id ? 'Retrying…' : 'Retry payout'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p className="flex items-center gap-1.5 text-sm text-zinc-400"><RotateCcw className="w-4 h-4" />Deposit was refunded to the student.</p>
          )}
        </div>
      ))}
    </div>
  )
}

function SecuredContent() {
  const { user } = useAuth()
  const isLister = user?.role === 'landlord' || user?.role === 'agent'

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center">
            <KeyRound className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{isLister ? 'Secured rooms' : 'Secured spaces'}</h1>
            <p className="text-zinc-400 text-sm mt-0.5">
              {isLister
                ? 'Students who locked your rooms with a deposit. Contact them to arrange move-in.'
                : 'Spaces you locked with a deposit, held safely until you move in.'}
            </p>
          </div>
        </div>
        {isLister ? <ListerView /> : <StudentView />}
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
