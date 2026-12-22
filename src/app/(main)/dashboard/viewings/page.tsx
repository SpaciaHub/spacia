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

const STATUS: Record<Viewing['status'], { label: string; tone: string }> = {
  pending: { label: 'Waiting', tone: 'wait' },
  confirmed: { label: 'Confirmed', tone: 'ok' },
  declined: { label: 'Declined', tone: 'bad' },
  cancelled: { label: 'Cancelled', tone: '' },
}

function when(value: string) {
  const d = new Date(value)
  const day = d.toLocaleDateString('en-NG', { timeZone: 'Africa/Lagos', weekday: 'short', day: 'numeric', month: 'short' })
  const time = d.toLocaleTimeString('en-NG', { timeZone: 'Africa/Lagos', hour: 'numeric', minute: '2-digit', hour12: true })
  return `${day}, ${time} WAT`
}

function ViewingsContent() {
  const { user } = useAuth()
  const { data: viewings = [], isLoading: loading, mutate, error: loadError, isValidating } = useTabData<Viewing[]>('viewings', 20000)
  const [updating, setUpdating] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [now] = useState(() => Date.now())


  async function updateStatus(id: string, status: string) {
    setUpdating(id)
    setError('')
    try {
      const updated = await api.viewings.updateStatus(id, status) as Viewing
      await mutate((prev = []) => prev.map((v) => v._id === id ? updated : v), { revalidate: false })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update this viewing. Try again.')
    }
    finally { setUpdating(null) }
  }

  const isLandlord = user?.role === 'landlord' || user?.role === 'agent'
  const pending = viewings.filter((v) => v.status === 'pending')
  const others = viewings.filter((v) => v.status !== 'pending')
  const next = viewings
    .filter((v) => v.status === 'confirmed' && new Date(v.requested_date).getTime() > now)
    .sort((a, b) => new Date(a.requested_date).getTime() - new Date(b.requested_date).getTime())[0]

  const description = loading || loadError
    ? isLandlord ? 'Requests from students who want to see your rooms.' : 'Rooms you have asked to see.'
    : isLandlord
      ? pending.length
        ? <><b>{pending.length} {pending.length === 1 ? 'request needs' : 'requests need'}</b> a reply. Confirm or decline so students can plan their trip.</>
        : 'You are up to date. New requests from students show up here.'
      : next
        ? <>Your next viewing is <b>{when(next.requested_date)}</b> at {next.listing_id?.title}.</>
        : pending.length
          ? <><b>{pending.length} {pending.length === 1 ? 'request is' : 'requests are'}</b> waiting for the lister to confirm.</>
          : 'Rooms you have asked to see, and what the lister said.'

  return (
    <DashboardShell
      title="Viewings"
      description={description}
      actions={!isLandlord ? <Link href="/listings" className="db-btn">Find rooms</Link> : undefined}
    >
      <RpNotice tone="bad">{error}</RpNotice>
      <RefreshNotice subject="viewings" error={loadError} busy={isValidating} retry={mutate} />
      {loading ? (
        <div>{[1, 2, 3].map((n) => <div key={n} className="db-skel" aria-hidden="true" />)}</div>
      ) : viewings.length === 0 ? loadError ? null : (
        <div className="rp-empty">
          <p className="rp-empty-t">No viewings yet.</p>
          <p className="rp-empty-s">
            {isLandlord ? 'When a student asks to see one of your rooms, the request lands here.' : 'Open a room and choose Request a viewing. You will see the reply here.'}
          </p>
          {!isLandlord && <Link href="/listings" className="db-btn">Browse rooms</Link>}
        </div>
      ) : (
        <>
          {pending.length > 0 && (
            <RpSection label={isLandlord ? 'Needs your reply' : 'Waiting for reply'} count={pending.length}>
              {pending.map((v) => <ViewingRow key={v._id} viewing={v} now={now} isLandlord={isLandlord} updating={updating} onUpdate={updateStatus} />)}
            </RpSection>
          )}
          {others.length > 0 && (
            <RpSection label="Answered" count={others.length}>
              {others.map((v) => <ViewingRow key={v._id} viewing={v} now={now} isLandlord={isLandlord} updating={updating} onUpdate={updateStatus} />)}
            </RpSection>
          )}
        </>
      )}
    </DashboardShell>
  )
}

function ViewingRow({ viewing, now, isLandlord, updating, onUpdate }: {
  viewing: Viewing
  now: number
  isLandlord: boolean
  updating: string | null
  onUpdate: (id: string, status: string) => void
}) {
  const listing = viewing.listing_id
  if (!listing) return <p className="rp-item-s">{when(viewing.requested_date)} · Listing removed</p>
  const photo = listing?.photos?.[0]
  const status = STATUS[viewing.status] ?? { label: viewing.status, tone: '' }
  const busy = updating === viewing._id
  const future = new Date(viewing.requested_date).getTime() > now
  const canCancel = future && viewing.status === 'confirmed'
  const isPending = viewing.status === 'pending'

  return (
    <article className="rp-item">
      <Link href={`/listings/${listing._id}`} className="rp-item-img" tabIndex={-1} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo ? <img src={photo} alt="" loading="lazy" /> : null}
      </Link>
      <div className="min-w-0">
        <Link href={`/listings/${listing._id}`} className="rp-item-t truncate">{listing.title}</Link>
        <p className="rp-item-s">
          <b>{when(viewing.requested_date)}</b> · {listing.address}
        </p>
        {isLandlord && viewing.student_id && (
          <p className="rp-item-s">
            {viewing.student_id.full_name}
            {viewing.student_id.phone ? <> · <a href={`tel:${viewing.student_id.phone}`} className="underline decoration-[var(--mo-signal)] underline-offset-4">{viewing.student_id.phone}</a></> : null}
          </p>
        )}
        {viewing.message && <p className="rp-item-q">&ldquo;{viewing.message}&rdquo;</p>}
        {(isPending || canCancel || (!isLandlord && viewing.can_review)) && (
          <div className="rp-acts">
            {canCancel && <button type="button" className="rp-act quiet" disabled={busy} onClick={() => onUpdate(viewing._id, 'cancelled')}>Cancel viewing</button>}
            {isPending && isLandlord && (
              <>
                <button type="button" className="rp-act sig" disabled={busy || !future} onClick={() => onUpdate(viewing._id, 'confirmed')}>{busy ? 'Saving…' : 'Confirm'}</button>
                <button type="button" className="rp-act quiet" disabled={busy} onClick={() => onUpdate(viewing._id, 'declined')}>Decline</button>
              </>
            )}
            {isPending && !isLandlord && (
              <button type="button" className="rp-act quiet" disabled={busy} onClick={() => onUpdate(viewing._id, 'cancelled')}>{busy ? 'Cancelling…' : 'Cancel request'}</button>
            )}
            {!isLandlord && viewing.can_review && (
              <Link href={`/listings/${listing._id}?review=1`} className="rp-act sig">Review this viewing</Link>
            )}
          </div>
        )}
      </div>
      <div className="rp-item-side">
        <span className={`db-tag ${status.tone}`}>{status.label}</span>
      </div>
    </article>
  )
}

export default function ViewingsPage() {
  return (
    <RequireAuth>
      <ViewingsContent />
    </RequireAuth>
  )
}
