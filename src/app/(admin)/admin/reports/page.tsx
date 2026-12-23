'use client'

import { useEffect, useState } from 'react'
import RequireAuth from '@/components/auth/RequireAuth'
import AdminFrame, { AdminChips, AdminListHead, AdminSkeleton } from '@/components/admin/AdminFrame'
import { API_BASE_URL } from '@/lib/api'

interface Report {
  _id: string
  reason: string
  details?: string
  conversation_id?: string
  message_id?: string
  photo_number?: number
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

const STATUS_TONE: Record<string, string> = {
  pending: 'wait',
  reviewing: 'sig',
  resolved: 'ok',
  dismissed: '',
}

const STATUSES = ['pending', 'reviewing', 'resolved', 'dismissed'] as const

function ReportsContent() {
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Report | null>(null)
  const [notes, setNotes] = useState('')
  const [updating, setUpdating] = useState(false)
  const [filterStatus, setFilterStatus] = useState('pending')

  useEffect(() => { fetchReports() }, [])

  // On narrow screens the detail opens above the list, so bring it into view.
  useEffect(() => {
    if (selected && window.innerWidth < 1024) document.getElementById('ad-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [selected])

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

  const openCount = reports.filter((r) => r.status === 'pending').length
  const day = (d: string) => new Date(d).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })

  return (
    <AdminFrame
      title="Reports"
      description={
        loading
          ? 'Loading reports…'
          : openCount === 0
            ? 'No open reports. Anything students or listers flag shows up here.'
            : <><b>{openCount} open</b>. Review each one, add a note, then resolve or dismiss.</>
      }
    >
      <div className="ad-tools" style={{ justifyContent: 'flex-start' }}>
        <AdminChips
          label="Filter by status"
          value={filterStatus}
          onChange={(v) => { setFilterStatus(v); setSelected(null) }}
          options={[
            ...STATUSES.map((s) => ({ value: s as string, label: s, count: loading ? undefined : reports.filter((r) => r.status === s).length })),
            { value: '', label: 'All', count: loading ? undefined : reports.length },
          ]}
        />
      </div>

      {loading ? (
        <AdminSkeleton rows={3} />
      ) : filtered.length === 0 ? (
        <>
          <AdminListHead label={`${filterStatus || 'All'} · 0`} />
          <p className="db-empty">No {filterStatus || ''} reports.</p>
        </>
      ) : (
        <div className={`ad-split ${selected ? '' : 'solo'}`}>
          <section>
            <AdminListHead label={`${filterStatus || 'All'} · ${filtered.length}`} right={<span>Reported</span>} />
            {filtered.map((report) => (
              <button
                key={report._id}
                type="button"
                onClick={() => { setSelected(report); setNotes(report.notes || '') }}
                className={`ad-row ${selected?._id === report._id ? 'on' : ''}`}
                aria-pressed={selected?._id === report._id}
              >
                <span className="ad-row-main">
                  <span className="ad-row-t">
                    <b>{report.reason}</b>
                    <span className={`db-tag ${STATUS_TONE[report.status] ?? ''}`}>{report.status}</span>
                  </span>
                  <span className="ad-row-s">
                    {report.reported_listing_id ? `Listing: ${report.reported_listing_id.title}` : null}
                    {report.reported_listing_id && report.reported_user_id ? ' · ' : null}
                    {report.reported_user_id ? `User: ${report.reported_user_id.full_name}` : null}
                    {!report.reported_listing_id && !report.reported_user_id ? (report.details || '—') : null}
                  </span>
                  {report.reporter_id && <span className="ad-row-s">From {report.reporter_id.full_name}</span>}
                </span>
                <span className="ad-row-side keep">
                  <span className="ad-meta">{day(report.createdAt)}</span>
                  <span className="ad-arrow" aria-hidden="true">→</span>
                </span>
              </button>
            ))}
          </section>

          {selected && (
            <aside id="ad-detail" className="ad-detail" aria-label="Report details">
              <div className="ad-detail-top">
                <div>
                  <p className="db-eyebrow">{selected.status} · {day(selected.createdAt)}</p>
                  <h2 style={{ marginTop: 10 }}>{selected.reason}</h2>
                </div>
                <button type="button" className="ad-close" onClick={() => setSelected(null)}>Close</button>
              </div>

              {selected.details && <p className="ad-text">{selected.details}</p>}

              <dl className="ad-kv">
                {selected.conversation_id && (
                  <div>
                    <dt>Chat photo {selected.photo_number}</dt>
                    <dd className="break-all">Conversation: {selected.conversation_id}<small>Message: {selected.message_id}</small></dd>
                  </div>
                )}
                {selected.reported_listing_id && (
                  <div>
                    <dt>Listing</dt>
                    <dd>
                      {selected.reported_listing_id.title}
                      {selected.reported_listing_id.status && <small>Status: {selected.reported_listing_id.status}</small>}
                    </dd>
                  </div>
                )}
                {selected.reported_user_id && (
                  <div>
                    <dt>Reported user</dt>
                    <dd>
                      {selected.reported_user_id.full_name}
                      <small>{selected.reported_user_id.email}</small>
                    </dd>
                  </div>
                )}
                {selected.reporter_id && (
                  <div>
                    <dt>Reporter</dt>
                    <dd>
                      {selected.reporter_id.full_name}
                      <small>{selected.reporter_id.email}</small>
                    </dd>
                  </div>
                )}
              </dl>

              {selected.action_taken && (
                <div className="ad-sec">
                  <p className="db-fig-l">Action trail</p>
                  <p className="ad-text muted">{selected.action_taken}</p>
                </div>
              )}

              {(selected.status === 'pending' || selected.status === 'reviewing') ? (
                <>
                  <label className="ad-sec" style={{ display: 'block' }}>
                    <span className="db-fig-l">Admin note (optional)</span>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="What did you check, and what happens next?"
                      className="ad-note"
                    />
                  </label>
                  <div className="ad-acts">
                    {selected.status === 'pending' && (
                      <button type="button" onClick={() => handleAction('reviewing')} disabled={updating} className="db-btn-ghost">
                        Mark reviewing
                      </button>
                    )}
                    <button type="button" onClick={() => handleAction('dismissed')} disabled={updating} className="db-btn-ghost">
                      Dismiss
                    </button>
                    <button type="button" onClick={() => handleAction('resolved')} disabled={updating} className="db-btn">
                      {updating ? 'Saving…' : 'Resolve'}
                    </button>
                  </div>
                </>
              ) : (
                <p className="ad-done">
                  <span className={`db-tag ${STATUS_TONE[selected.status] ?? ''}`}>{selected.status === 'resolved' ? 'Resolved' : 'Dismissed'}</span>
                  {selected.notes && <span style={{ display: 'block', marginTop: 8 }}>{selected.notes}</span>}
                </p>
              )}
            </aside>
          )}
        </div>
      )}
    </AdminFrame>
  )
}

export default function AdminReportsPage() {
  return (
    <RequireAuth role="admin">
      <ReportsContent />
    </RequireAuth>
  )
}
