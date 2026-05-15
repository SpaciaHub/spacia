'use client'

import { useEffect, useState } from 'react'
import { CalendarDays, CheckCircle, Star, XCircle, X } from 'lucide-react'
import Link from 'next/link'
import RequireAuth from '@/components/auth/RequireAuth'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

interface Viewing {
  _id: string
  status: 'pending' | 'confirmed' | 'declined' | 'cancelled'
  requested_date: string
  message?: string
  listing_id: { _id: string; title: string; address: string; photos?: string[] }
  student_id: { full_name: string; phone: string; email: string }
  createdAt: string
  can_review?: boolean
}

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  confirmed: 'bg-green-500/10 text-green-400 border-green-500/20',
  declined: 'bg-red-500/10 text-red-400 border-red-500/20',
  cancelled: 'bg-zinc-700 text-zinc-400 border-zinc-600',
}

function ViewingsContent() {
  const { user } = useAuth()
  const [viewings, setViewings] = useState<Viewing[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)

  useEffect(() => {
    api.viewings.getAll()
      .then((data) => setViewings(data as Viewing[]))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function updateStatus(id: string, status: string) {
    setUpdating(id)
    try {
      const updated = await api.viewings.updateStatus(id, status) as Viewing
      setViewings((prev) => prev.map((v) => v._id === id ? updated : v))
    } catch {}
    finally { setUpdating(null) }
  }

  const isLandlord = user?.role === 'landlord' || user?.role === 'agent'
  const pending = viewings.filter((v) => v.status === 'pending')
  const others = viewings.filter((v) => v.status !== 'pending')

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-indigo-600/20 rounded-xl flex items-center justify-center">
            <CalendarDays className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Viewings</h1>
            <p className="text-zinc-400 text-sm mt-0.5">
              {isLandlord ? 'Viewing requests from prospective tenants' : 'Your scheduled viewings'}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-28 bg-zinc-900 rounded-2xl animate-pulse" />)}
          </div>
        ) : viewings.length === 0 ? (
          <div className="text-center py-24 bg-zinc-900 border border-zinc-800 rounded-2xl">
            <CalendarDays className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
            <p className="text-zinc-400 font-medium mb-1">No viewings yet</p>
            <p className="text-zinc-500 text-sm">
              {isLandlord ? 'Viewing requests will appear here when students request them.' : 'Request a viewing from any listing page.'}
            </p>
            {!isLandlord && (
              <Link href="/listings" className="inline-block mt-4 text-sm text-indigo-400 hover:text-indigo-300">
                Browse listings
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {pending.length > 0 && (
              <div>
                <h2 className="text-sm font-medium text-zinc-400 mb-3">Pending ({pending.length})</h2>
                <div className="space-y-3">
                  {pending.map((v) => (
                    <ViewingCard key={v._id} viewing={v} isLandlord={isLandlord} updating={updating} onUpdate={updateStatus} />
                  ))}
                </div>
              </div>
            )}
            {others.length > 0 && (
              <div>
                <h2 className="text-sm font-medium text-zinc-400 mb-3">Past & resolved</h2>
                <div className="space-y-3">
                  {others.map((v) => (
                    <ViewingCard key={v._id} viewing={v} isLandlord={isLandlord} updating={updating} onUpdate={updateStatus} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function ViewingCard({ viewing, isLandlord, updating, onUpdate }: {
  viewing: Viewing
  isLandlord: boolean
  updating: string | null
  onUpdate: (id: string, status: string) => void
}) {
  const date = new Date(viewing.requested_date)
  const isPending = viewing.status === 'pending'

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="min-w-0 flex-1">
          <Link href={`/listings/${viewing.listing_id._id}`} className="font-medium text-white hover:text-indigo-300 transition-colors truncate block">
            {viewing.listing_id.title}
          </Link>
          <p className="text-xs text-zinc-500 mt-0.5">{viewing.listing_id.address}</p>
        </div>
        <span className={`text-xs px-2.5 py-1 rounded-full border font-medium shrink-0 ${STATUS_STYLES[viewing.status]}`}>
          {viewing.status}
        </span>
      </div>

      <div className="flex items-center gap-4 text-sm text-zinc-400 mb-3">
        <span className="flex items-center gap-1.5">
          <CalendarDays className="w-3.5 h-3.5" />
          {date.toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </span>
      </div>

      {isLandlord && (
        <div className="flex items-center gap-2 text-sm text-zinc-300 mb-3 bg-zinc-800 rounded-lg px-3 py-2">
          <div className="w-6 h-6 rounded-full bg-indigo-600/30 flex items-center justify-center text-xs font-medium text-indigo-300 shrink-0">
            {viewing.student_id.full_name[0]}
          </div>
          <div className="min-w-0">
            <span className="font-medium">{viewing.student_id.full_name}</span>
            <span className="text-zinc-500 text-xs ml-2">{viewing.student_id.phone}</span>
          </div>
        </div>
      )}

      {viewing.message && (
        <p className="text-sm text-zinc-400 italic mb-3">&ldquo;{viewing.message}&rdquo;</p>
      )}

      {isPending && (
        <div className="flex gap-2">
          {isLandlord ? (
            <>
              <button
                onClick={() => onUpdate(viewing._id, 'declined')}
                disabled={updating === viewing._id}
                className="flex-1 flex items-center justify-center gap-1.5 border border-red-500/40 text-red-400 py-2 rounded-xl text-sm hover:bg-red-500/10 transition-colors disabled:opacity-50"
              >
                <XCircle className="w-4 h-4" />
                Decline
              </button>
              <button
                onClick={() => onUpdate(viewing._id, 'confirmed')}
                disabled={updating === viewing._id}
                className="flex-1 flex items-center justify-center gap-1.5 bg-green-600 text-white py-2 rounded-xl text-sm font-medium hover:bg-green-500 transition-colors disabled:opacity-50"
              >
                <CheckCircle className="w-4 h-4" />
                Confirm
              </button>
            </>
          ) : (
            <button
              onClick={() => onUpdate(viewing._id, 'cancelled')}
              disabled={updating === viewing._id}
              className="flex items-center gap-1.5 border border-zinc-700 text-zinc-400 px-4 py-2 rounded-xl text-sm hover:bg-zinc-800 transition-colors disabled:opacity-50"
            >
              <X className="w-4 h-4" />
              Cancel request
            </button>
          )}
        </div>
      )}
      {!isLandlord && viewing.can_review && (
        <Link
          href={`/listings/${viewing.listing_id._id}?review=1`}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/40 py-2 text-sm font-medium text-amber-300 transition-colors hover:bg-amber-500/10"
        >
          <Star className="h-4 w-4" />
          Review this viewing
        </Link>
      )}
    </div>
  )
}

export default function ViewingsPage() {
  return (
    <RequireAuth>
      <ViewingsContent />
    </RequireAuth>
  )
}
