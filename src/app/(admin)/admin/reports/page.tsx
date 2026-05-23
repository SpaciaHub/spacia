'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ChevronLeft, Flag, CheckCircle, XCircle } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import { API_BASE_URL } from '@/lib/api'

interface Report {
  _id: string
  reason: string
  details?: string
  status: 'pending' | 'reviewing' | 'resolved' | 'dismissed'
  reporter_id?: { full_name: string; email: string }
  reported_user_id?: { full_name: string; email: string }
  reported_listing_id?: { title: string; status?: string }
  createdAt: string
  notes?: string
  action_taken?: string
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
  pending: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  reviewing: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  resolved: 'bg-green-500/10 text-green-400 border-green-500/20',
  dismissed: 'bg-zinc-700 text-zinc-400 border-zinc-600',
}

function ReportsContent() {
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Report | null>(null)
  const [notes, setNotes] = useState('')
  const [updating, setUpdating] = useState(false)
  const [filterStatus, setFilterStatus] = useState('pending')

  useEffect(() => { fetchReports() }, [])

  async function fetchReports() {
    try {
      const data = await adminRequest('/admin/reports')
      setReports(data)
    } catch {} finally { setLoading(false) }
  }

  async function handleAction(status: 'reviewing' | 'resolved' | 'dismissed') {
    if (!selected) return
    setUpdating(true)
    try {
      const updated = await adminRequest(`/admin/reports/${selected._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, notes }),
      })
      setReports((prev) => prev.map((r) => r._id === selected._id ? { ...r, ...updated } : r))
      setSelected(null)
      setNotes('')
    } catch {} finally { setUpdating(false) }
  }

  const filtered = reports.filter((r) => !filterStatus || r.status === filterStatus)

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <Link href="/admin" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white mb-6 w-fit transition-colors">
          <ChevronLeft className="w-4 h-4" />
          Admin dashboard
        </Link>

        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-500/20 rounded-xl flex items-center justify-center">
              <Flag className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Reports</h1>
              <p className="text-zinc-400 text-sm mt-0.5">{reports.filter((r) => r.status === 'pending').length} open</p>
            </div>
          </div>
          <div className="flex gap-2">
            {['pending', 'reviewing', 'resolved', 'dismissed'].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStatus(s === filterStatus ? '' : s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  filterStatus === s
                    ? 'bg-indigo-600 border-indigo-500 text-white'
                    : 'border-zinc-700 text-zinc-400 hover:border-zinc-600'
                }`}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-zinc-900 rounded-2xl animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 bg-zinc-900 border border-zinc-800 rounded-2xl">
            <CheckCircle className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
            <p className="text-zinc-500 text-sm">No {filterStatus || ''} reports</p>
          </div>
        ) : (
          <div className="flex gap-6">
            {/* List */}
            <div className="flex-1 space-y-3">
              {filtered.map((report) => (
                <button
                  key={report._id}
                  onClick={() => { setSelected(report); setNotes(report.notes || '') }}
                  className={`w-full text-left bg-zinc-900 border rounded-2xl p-5 hover:border-zinc-600 transition-colors ${
                    selected?._id === report._id ? 'border-indigo-500' : 'border-zinc-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-medium text-white text-sm mb-1">{report.reason}</p>
                      {report.reported_listing_id && (
                        <p className="text-xs text-zinc-500">Listing: {report.reported_listing_id.title}</p>
                      )}
                      {report.reported_user_id && (
                        <p className="text-xs text-zinc-500">User: {report.reported_user_id.full_name}</p>
                      )}
                      {report.reporter_id && (
                        <p className="text-xs text-zinc-600 mt-1">Reported by {report.reporter_id.full_name}</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${STATUS_STYLES[report.status]}`}>
                        {report.status}
                      </span>
                      <span className="text-xs text-zinc-600">
                        {new Date(report.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Detail panel */}
            {selected && (
              <div className="w-80 shrink-0 bg-zinc-900 border border-zinc-800 rounded-2xl p-6 h-fit sticky top-6">
                <h2 className="font-semibold text-white mb-4">Report details</h2>
                <div className="space-y-3 text-sm mb-4">
                  <div>
                    <p className="text-zinc-500 text-xs mb-0.5">Reason</p>
                    <p className="text-white">{selected.reason}</p>
                  </div>
                  {selected.details && (
                    <div>
                      <p className="text-zinc-500 text-xs mb-0.5">Details</p>
                      <p className="text-zinc-300">{selected.details}</p>
                    </div>
                  )}
                  {selected.reported_listing_id && (
                    <div>
                      <p className="text-zinc-500 text-xs mb-0.5">Listing</p>
                      <p className="text-zinc-300">{selected.reported_listing_id.title}</p>
                      {selected.reported_listing_id.status && (
                        <p className="mt-1 text-xs text-zinc-500">Status: {selected.reported_listing_id.status}</p>
                      )}
                    </div>
                  )}
                  {selected.reported_user_id && (
                    <div>
                      <p className="text-zinc-500 text-xs mb-0.5">Reported user</p>
                      <p className="text-zinc-300">{selected.reported_user_id.full_name}</p>
                      <p className="text-zinc-500 text-xs">{selected.reported_user_id.email}</p>
                    </div>
                  )}
                  {selected.reporter_id && (
                    <div>
                      <p className="text-zinc-500 text-xs mb-0.5">Reporter</p>
                      <p className="text-zinc-300">{selected.reporter_id.full_name}</p>
                    </div>
                  )}
                </div>

                {selected.action_taken && (
                  <div className="mb-4 rounded-xl border border-indigo-500/20 bg-indigo-500/5 px-3 py-2">
                    <p className="text-xs font-medium text-indigo-300">Action trail</p>
                    <p className="mt-1 text-xs leading-5 text-zinc-300">{selected.action_taken}</p>
                  </div>
                )}

                {(selected.status === 'pending' || selected.status === 'reviewing') && (
                  <>
                    <div className="mb-4">
                      <label className="block text-xs font-medium text-zinc-400 mb-1">Admin notes (optional)</label>
                      <textarea
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Add a note…"
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                      />
                    </div>
                    <div className="flex gap-2">
                      {selected.status === 'pending' && (
                        <button
                          onClick={() => handleAction('reviewing')}
                          disabled={updating}
                          className="flex-1 flex items-center justify-center gap-1.5 border border-indigo-500/30 text-indigo-300 py-2 rounded-xl text-xs font-medium hover:bg-indigo-500/10 transition-colors disabled:opacity-50"
                        >
                          Review
                        </button>
                      )}
                      <button
                        onClick={() => handleAction('dismissed')}
                        disabled={updating}
                        className="flex-1 flex items-center justify-center gap-1.5 border border-zinc-700 text-zinc-400 py-2 rounded-xl text-xs font-medium hover:bg-zinc-800 transition-colors disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Dismiss
                      </button>
                      <button
                        onClick={() => handleAction('resolved')}
                        disabled={updating}
                        className="flex-1 flex items-center justify-center gap-1.5 bg-green-600 text-white py-2 rounded-xl text-xs font-medium hover:bg-green-500 transition-colors disabled:opacity-50"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Resolve
                      </button>
                    </div>
                  </>
                )}

                {selected.status !== 'pending' && (
                  <div className="text-center py-2">
                    <span className={`text-sm font-medium ${STATUS_STYLES[selected.status].split(' ')[1]}`}>
                      {selected.status === 'resolved' ? 'Resolved' : 'Dismissed'}
                    </span>
                    {selected.notes && <p className="text-xs text-zinc-500 mt-1">{selected.notes}</p>}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function AdminReportsPage() {
  return (
    <RequireAuth role="admin">
      <ReportsContent />
    </RequireAuth>
  )
}
