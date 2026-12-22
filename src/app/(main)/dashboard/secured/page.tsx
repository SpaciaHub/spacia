'use client'

import { useTabData } from '@/lib/useTabData'

import { useState } from 'react'
import Link from 'next/link'
import RequireAuth from '@/components/auth/RequireAuth'
import DashboardShell from '@/components/dashboard/DashboardShell'
import RefreshNotice from '@/components/dashboard/RefreshNotice'
import { RpNotice, RpSection } from '@/components/roofline/RooflinePage'
import '@/components/roofline/roofline.css'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

interface Reservation {
  _id: string
  status: 'pending' | 'processing' | 'held' | 'released' | 'refunding' | 'refunded' | 'cancelled'
  deposit_amount: number
  platform_fee: number
  landlord_amount: number
  payout_status?: 'none' | 'pending' | 'processing' | 'paid' | 'failed'
  refund_status?: 'none' | 'processing' | 'done' | 'failed'
  createdAt: string
  listing_id: { _id: string; title: string; address: string; photos?: string[]; price_per_year?: number } | null
  student_id?: { _id: string; full_name: string; phone?: string; email?: string }
}

function refundLabel(r: Reservation) {
  return r.refund_status === 'done' ? 'Refund processed' : r.refund_status === 'failed' ? 'Refund failed' : 'Refund pending'
}

function naira(n: number) {
  return `₦${(n || 0).toLocaleString('en-NG')}`
}

function since(value: string) {
  return new Date(value).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
}

// Server mutation responses aren't populated — keep the existing student/listing objects
// so the row doesn't lose the name + title after an action.
function mergeReservation(existing: Reservation, updated: Reservation): Reservation {
  return { ...existing, ...updated, listing_id: existing.listing_id, student_id: existing.student_id }
}

function ListingCell({ r }: { r: Reservation }) {
  const photo = r.listing_id?.photos?.[0]
  return (
    <>
      {r.listing_id ? (
        <Link href={`/listings/${r.listing_id._id}`} className="rp-item-img" tabIndex={-1} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo ? <img src={photo} alt="" loading="lazy" /> : null}
        </Link>
      ) : <span className="rp-item-img" aria-hidden="true" />}
    </>
  )
}

function Title({ r }: { r: Reservation }) {
  return r.listing_id
    ? <Link href={`/listings/${r.listing_id._id}`} className="rp-item-t truncate">{r.listing_id.title}</Link>
    : <p className="rp-item-t rp-muted">Listing removed</p>
}

// ---------------- Student view ----------------
function StudentView() {
  const { data: reservations = [], isLoading: loading, mutate, error: loadError, isValidating } = useTabData<Reservation[]>('studentReservations')
  const [updating, setUpdating] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')


  async function confirmMoveIn(id: string) {
    if (!window.confirm('Confirm you have moved in? This releases your deposit to the landlord and cannot be undone.')) return
    setError(''); setNotice(''); setUpdating(id)
    try {
      const res = await api.reservations.confirm(id) as { reservation: Reservation }
      await mutate((prev = []) => prev.map((r) => r._id === id ? mergeReservation(r, res.reservation) : r), { revalidate: false })
      setNotice('Move-in confirmed.')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not confirm move-in')
    } finally { setUpdating(null) }
  }

  async function requestRefund(id: string) {
    if (!window.confirm('Request a refund of your deposit? Use this if the listing was fake or the landlord did not show up.')) return
    setError(''); setNotice(''); setUpdating(id)
    try {
      const res = await api.reservations.refund(id) as { reservation: Reservation }
      await mutate((prev = []) => prev.map((r) => r._id === id ? mergeReservation(r, res.reservation) : r), { revalidate: false })
      setNotice(refundLabel(res.reservation))
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not request refund')
    } finally { setUpdating(null) }
  }

  async function retryRefund(id: string) {
    setError(''); setNotice(''); setUpdating(id)
    try {
      const res = await api.reservations.retryRefund(id) as { reservation: Reservation; refund_status?: string }
      await mutate((prev = []) => prev.map((r) => r._id === id ? mergeReservation(r, res.reservation) : r), { revalidate: false })
      setNotice(refundLabel(res.reservation))
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not retry refund')
    } finally { setUpdating(null) }
  }

  if (loading) return <div>{[1, 2].map((i) => <div key={i} className="db-skel" aria-hidden="true" />)}</div>
  const refresh = <RefreshNotice subject="secured rooms" error={loadError} busy={isValidating} retry={mutate} />
  if (reservations.length === 0) return loadError ? refresh : (
    <div className="rp-empty">
      <p className="rp-empty-t">No secured spaces yet.</p>
      <p className="rp-empty-s">Online deposits are unavailable. You can still arrange viewings.</p>
      <Link href="/listings" className="db-btn">Browse rooms</Link>
    </div>
  )

  const held = reservations.filter((r) => r.status === 'held')
  const rest = reservations.filter((r) => r.status !== 'held')

  const row = (r: Reservation) => {
    const busy = updating === r._id
    return (
      <article key={r._id} className="rp-item">
        <ListingCell r={r} />
        <div className="min-w-0">
          <Title r={r} />
          <p className="rp-item-s">{r.listing_id?.address ? `${r.listing_id.address} · ` : ''}Secured {since(r.createdAt)}</p>
          {r.status === 'held' ? (
            <>
              <p className="rp-item-s">Held by Spacia and counts toward your rent. Confirm once you have the keys.</p>
              <div className="rp-acts">
                <button type="button" className="rp-act sig" disabled={busy} onClick={() => confirmMoveIn(r._id)}>{busy ? 'Working…' : 'Confirm move-in'}</button>
                <button type="button" className="rp-act quiet" disabled={busy} onClick={() => requestRefund(r._id)}>Request refund</button>
              </div>
            </>
          ) : r.status === 'released' ? (
            <p className="rp-item-s">Move-in confirmed.</p>
          ) : r.refund_status === 'failed' ? (
            <>
              <p className="rp-item-s">The refund didn&apos;t go through. Retry it, or contact support if it keeps failing.</p>
              <div className="rp-acts">
                <button type="button" className="rp-act sig" disabled={busy} onClick={() => retryRefund(r._id)}>{busy ? 'Retrying…' : 'Retry refund'}</button>
              </div>
            </>
          ) : r.status === 'pending' || r.status === 'processing' ? (
            <p className="rp-item-s">Waiting for your payment to clear.</p>
          ) : (
            <p className="rp-item-s">{refundLabel(r)}</p>
          )}
        </div>
        <div className="rp-item-side">
          <span className="rp-amount">{naira(r.deposit_amount)}</span>
          <span className={`db-tag ${r.status === 'held' ? 'sig' : r.status === 'released' ? 'ok' : r.refund_status === 'failed' ? 'bad' : r.status === 'pending' ? 'wait' : ''}`}>
            {r.status === 'held' ? 'Held' : r.status === 'released' ? 'Moved in' : r.status.startsWith('refund') ? refundLabel(r) : r.status}
          </span>
        </div>
      </article>
    )
  }

  return (
    <>
      <RpNotice tone="ok">{notice}</RpNotice>
      <RpNotice tone="bad">{error}</RpNotice>
      {refresh}
      {held.length > 0 && <RpSection label="Deposit held" count={held.length}>{held.map(row)}</RpSection>}
      {rest.length > 0 && <RpSection label="Other reservations" count={rest.length}>{rest.map(row)}</RpSection>}
    </>
  )
}

// ---------------- Lister view ----------------
function ListerView() {
  const { data: reservations = [], isLoading: loading, mutate, error: loadError, isValidating } = useTabData<Reservation[]>('receivedReservations')
  const [updating, setUpdating] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')


  async function cancelAndRefund(id: string) {
    if (!window.confirm('Cancel this secure and refund the student? The room goes back on the market.')) return
    setError(''); setNotice(''); setUpdating(id)
    try {
      const res = await api.reservations.refund(id) as { reservation: Reservation }
      await mutate((prev = []) => prev.map((r) => r._id === id ? mergeReservation(r, res.reservation) : r), { revalidate: false })
      setNotice(refundLabel(res.reservation))
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not refund')
    } finally { setUpdating(null) }
  }

  async function retryPayout(id: string) {
    setError(''); setNotice(''); setUpdating(id)
    try {
      const res = await api.reservations.retryPayout(id) as { reservation: Reservation; payout_status?: string }
      await mutate((prev = []) => prev.map((r) => r._id === id ? mergeReservation(r, res.reservation) : r), { revalidate: false })
      if (res.payout_status === 'paid' || res.reservation?.payout_status === 'paid') {
        setNotice(`Payout sent. ${naira(res.reservation?.landlord_amount ?? 0)} is on its way to your bank account.`)
      } else if (res.payout_status === 'failed') {
        setError('Payout failed. Check your account or contact Spacia support.')
      } else {
        setNotice('Payout pending.')
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not retry payout')
    } finally { setUpdating(null) }
  }

  if (loading) return <div>{[1, 2].map((i) => <div key={i} className="db-skel" aria-hidden="true" />)}</div>
  const refresh = <RefreshNotice subject="secured rooms" error={loadError} busy={isValidating} retry={mutate} />
  if (reservations.length === 0) return loadError ? refresh : (
    <div className="rp-empty">
      <p className="rp-empty-t">No secured rooms yet.</p>
      <p className="rp-empty-s">Student deposits are currently unavailable.</p>
    </div>
  )

  return (
    <>
      <RpNotice tone="ok">{notice}</RpNotice>
      <RpNotice tone="bad">{error}</RpNotice>
      {refresh}
      <RpSection label="Secured rooms" count={reservations.length}>
        {reservations.map((r) => {
          const busy = updating === r._id
          const payoutIssue = r.status === 'released' && (r.payout_status === 'pending' || r.payout_status === 'failed')
          return (
            <article key={r._id} className="rp-item">
              <ListingCell r={r} />
              <div className="min-w-0">
                <Title r={r} />
                {r.student_id && (
                  <p className="rp-item-s">
                    <b>{r.student_id.full_name}</b>
                    {r.student_id.phone && <> · <a href={`tel:${r.student_id.phone}`} className="underline decoration-[var(--mo-signal)] underline-offset-4">{r.student_id.phone}</a></>}
                    {r.student_id.email && <> · <a href={`mailto:${r.student_id.email}`} className="underline decoration-[var(--mo-signal)] underline-offset-4">{r.student_id.email}</a></>}
                  </p>
                )}
                {r.status === 'held' ? (
                  <>
                    <p className="rp-item-s">You receive <b>{naira(r.landlord_amount)}</b> when the student confirms move-in.</p>
                    <div className="rp-acts">
                      <button type="button" className="rp-act bad" disabled={busy} onClick={() => cancelAndRefund(r._id)}>{busy ? 'Working…' : 'Cancel and refund student'}</button>
                    </div>
                  </>
                ) : r.status === 'released' ? (
                  <>
                    <p className="rp-item-s">
                      Moved in. <b>{naira(r.landlord_amount)}</b> {r.payout_status === 'paid' ? 'sent to your account.' : r.payout_status === 'failed' ? 'payout failed.' : 'payout pending.'}
                    </p>
                    {payoutIssue && (
                      <div className="rp-acts">
                        <button type="button" className="rp-act sig" disabled={busy} onClick={() => retryPayout(r._id)}>{busy ? 'Retrying…' : 'Retry payout'}</button>
                        <Link href="/dashboard/payout" className="rp-act quiet">Check payout account</Link>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="rp-item-s">{r.status.startsWith('refund') ? refundLabel(r) : 'Checking deposit.'}</p>
                )}
              </div>
              <div className="rp-item-side">
                <span className="rp-amount">{naira(r.deposit_amount)}</span>
                <span className={`db-tag ${r.status === 'held' ? 'sig' : r.status === 'released' ? (r.payout_status === 'failed' ? 'bad' : 'ok') : ''}`}>
                  {r.status === 'held' ? 'Awaiting move-in' : r.status === 'released' ? (r.payout_status === 'failed' ? 'Payout failed' : 'Moved in') : r.status.startsWith('refund') ? refundLabel(r) : r.status}
                </span>
              </div>
            </article>
          )
        })}
      </RpSection>
    </>
  )
}

function SecuredContent() {
  const { user } = useAuth()
  const isLister = user?.role === 'landlord' || user?.role === 'agent'

  return (
    <DashboardShell
      title={isLister ? 'Secured rooms' : 'Secured spaces'}
      description={isLister
        ? 'Students who held your rooms with a deposit. Contact them to arrange move-in.'
        : 'Rooms you held with a deposit. Spacia keeps it until you confirm move-in.'}
    >
      {isLister ? <ListerView /> : <StudentView />}
    </DashboardShell>
  )
}

export default function SecuredPage() {
  return (
    <RequireAuth>
      <SecuredContent />
    </RequireAuth>
  )
}
