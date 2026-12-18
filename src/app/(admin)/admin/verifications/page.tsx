'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import RequireAuth from '@/components/auth/RequireAuth'
import AdminFrame, { AdminListHead, AdminSkeleton } from '@/components/admin/AdminFrame'
import { API_BASE_URL } from '@/lib/api'

interface Applicant {
  _id: string
  full_name: string
  email: string
  phone: string
  role: string
  nin?: string
  cac_number?: string
  verification_method?: 'in_person' | 'automated'
  verification_consent_at?: string
  verification_docs?: string[]
  verification_status: string
  createdAt: string
}

function DocumentPreview({ id, number }: { id: string; number: number }) {
  const [url, setUrl] = useState('')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    let preview = ''
    fetch(`${API_BASE_URL}/verification/documents/${id}`, {
      headers: { Authorization: 'Bearer ' + localStorage.getItem('token') }, signal: controller.signal,
    }).then(res => {
      if (!res.ok) throw new Error()
      return res.blob()
    }).then(blob => {
      if (controller.signal.aborted) return
      preview = URL.createObjectURL(blob)
      setUrl(preview)
    }).catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => { controller.abort(); if (preview) URL.revokeObjectURL(preview) }
  }, [id])
  if (failed) return <span>Document unavailable</span>
  return url ? <a href={url} target="_blank" rel="noreferrer">
    <Image unoptimized src={url} alt={`Document ${number}`} fill sizes="120px" className="object-cover" />
  </a> : <span>Loading...</span>
}

function QueueContent() {
  const [error, setError] = useState('')
  const [applicants, setApplicants] = useState<Applicant[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const [idChecked, setIdChecked] = useState(false)
  const [authorityChecked, setAuthorityChecked] = useState(false)
  const [selected, setSelected] = useState<Applicant | null>(null)

  useEffect(() => {
    fetchQueue()
  }, [])

  // On narrow screens the detail opens above the list, so bring it into view.
  useEffect(() => {
    if (selected && window.innerWidth < 1024) document.getElementById('ad-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [selected])

  async function fetchQueue() {
    try {
      const data = await request('/admin/verifications')
      setApplicants(data as Applicant[])
    } catch { setError('Could not load applications.') } finally { setLoading(false) }
  }

  async function handleDecision(id: string, status: 'verified' | 'suspended') {
    setUpdating(id)
    setError('')
    try {
      await request(`/admin/verifications/${id}`, { method: 'PATCH', body: JSON.stringify({
        status, method: selected?.verification_method, submitted_at: selected?.verification_consent_at,
        id_checked: idChecked, authority_checked: authorityChecked,
      }) })
      setApplicants((prev) => prev.filter((a) => a._id !== id))
      if (selected?._id === id) setSelected(null)
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not update this application.') } finally { setUpdating(null) }
  }

  function verificationLevels(applicant: Applicant) {
    return [
      { label: 'Contact details on file', passed: Boolean(applicant.phone) },
      { label: 'NIN submitted', passed: Boolean(applicant.nin) },
      { label: 'Property or agency documents uploaded', passed: Boolean(applicant.verification_docs?.length) },
      { label: 'CAC supplied', passed: Boolean(applicant.cac_number) },
    ]
  }

  return (
    <AdminFrame
      title="Verification queue"
      description={
        loading
          ? 'Loading applications…'
          : applicants.length === 0
            ? 'No one is waiting. New landlord and agent applications show up here.'
            : <><b>{applicants.length} pending</b>. Check contact details, NIN and documents, then approve or reject.</>
      }
    >
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <AdminSkeleton rows={3} />
      ) : applicants.length === 0 ? (
        <>
          <AdminListHead label="Pending · 0" />
          <p className="db-empty">The queue is clear.</p>
        </>
      ) : (
        <div className={`ad-split ${selected ? '' : 'solo'}`}>
          <section>
            <AdminListHead label={`Pending · ${applicants.length}`} right={<span className="ad-hide-m">Applied</span>} />
            {applicants.map((a) => {
              const passed = verificationLevels(a).filter((l) => l.passed).length
              return (
                <button key={a._id} type="button" onClick={() => { setSelected(a); setIdChecked(false); setAuthorityChecked(false) }} className={`ad-row ${selected?._id === a._id ? 'on' : ''}`} aria-pressed={selected?._id === a._id}>
                  <span className="db-av" aria-hidden="true">{a.full_name.trim().charAt(0).toUpperCase()}</span>
                  <span className="ad-row-main">
                    <span className="ad-row-t">
                      <b>{a.full_name}</b>
                      <span className="db-tag">{a.role}</span>
                    </span>
                    <span className="ad-row-s">{a.email}</span>
                  </span>
                  <span className="ad-row-side keep">
                    <span className={`db-tag ${passed === 4 ? 'ok' : 'wait'}`}>{a.verification_method === 'in_person' ? 'In person' : passed + '/4 checks'}</span>
                    <span className="ad-meta ad-hide-m">{new Date(a.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}</span>
                    <span className="ad-arrow" aria-hidden="true">→</span>
                  </span>
                </button>
              )
            })}
          </section>

          {selected && (
            <aside id="ad-detail" className="ad-detail" aria-label={`Application from ${selected.full_name}`}>
              <div className="ad-detail-top">
                <div>
                  <p className="db-eyebrow">Pending · {selected.role}</p>
                  <h2 style={{ marginTop: 10 }}>{selected.full_name}</h2>
                </div>
                <button type="button" className="ad-close" onClick={() => setSelected(null)}>Close</button>
              </div>

              <dl className="ad-kv">
                <div><dt>Email</dt><dd>{selected.email}</dd></div>
                <div><dt>Phone</dt><dd>{selected.phone || '—'}</dd></div>
                {selected.nin && <div><dt>NIN</dt><dd className="mono">{selected.nin}</dd></div>}
                {selected.cac_number && <div><dt>CAC</dt><dd className="mono">{selected.cac_number}</dd></div>}
                <div><dt>Applied</dt><dd>{new Date(selected.createdAt).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}</dd></div>
              </dl>

              <div className="ad-sec">
                <p className="db-fig-l">Checks</p>
                {selected.verification_method === 'in_person' ? (
                  <div className="my-4 space-y-4 text-sm">
                    <label className="flex items-start gap-2"><input type="checkbox" checked={idChecked} onChange={e => setIdChecked(e.target.checked)} />I met this agent and matched their name and face to their original photo ID.</label>
                    <label className="flex items-start gap-2"><input type="checkbox" checked={authorityChecked} onChange={e => setAuthorityChecked(e.target.checked)} />I checked the signed authorisation for this property in person.</label>
                  </div>
                ) : <ul className="ad-checks">
                  {verificationLevels(selected).map((level) => (
                    <li key={level.label} className={level.passed ? 'ok' : undefined}>
                      <i aria-hidden="true">{level.passed ? '✓' : ''}</i>
                      {level.label}
                      <span className="sr-only">{level.passed ? ' (done)' : ' (missing)'}</span>
                    </li>
                  ))}
                </ul>}
              </div>

              {selected.verification_docs && selected.verification_docs.length > 0 && (
                <div className="ad-sec">
                  <p className="db-fig-l">Documents · {selected.verification_docs.length}</p>
                  <div className="ad-docs">
                    {selected.verification_docs.map((url, i) => (
                      /^[a-f0-9]{24}$/i.test(url)
                        ? <DocumentPreview key={url} id={url} number={i + 1} />
                        : <span key={i}>Legacy upload. Request a private resubmission.</span>
                    ))}
                  </div>
                </div>
              )}

              <div className="ad-acts">
                <button
                  type="button"
                  onClick={() => handleDecision(selected._id, 'suspended')}
                  disabled={updating === selected._id}
                  className="db-btn-ghost bad"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision(selected._id, 'verified')}
                  disabled={updating === selected._id || (selected.verification_method === 'in_person' ? !idChecked || !authorityChecked : selected.verification_method !== 'automated')}
                  className="db-btn"
                >
                  {updating === selected._id ? 'Saving…' : 'Approve'}
                </button>
              </div>
            </aside>
          )}
        </div>
      )}
    </AdminFrame>
  )
}

// inline request helper (admin routes need auth)
async function request(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem('token')
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.message)
  return data
}

export default function VerificationsPage() {
  return (
    <RequireAuth role="admin">
      <QueueContent />
    </RequireAuth>
  )
}
