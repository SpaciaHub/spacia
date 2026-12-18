'use client'

import Link from 'next/link'
import { useState } from 'react'
import { api } from '@/lib/api'
import { money, type Overview } from './overview-data'

export function Photo({ src, alt = '', className }: { src?: string | null; alt?: string; className?: string }) {
  if (!src) return <span className={`ph ${className || ''}`} aria-hidden="true" />
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" className={className} />
}

export function PayNowButton({ listingId, className = 'mr-btn', label = 'Pay listing fee' }: { listingId: string; className?: string; label?: string }) {
  const [loading, setLoading] = useState(false)

  async function handlePay() {
    setLoading(true)
    try {
      const { authorization_url } = await api.payments.initialize(listingId)
      window.location.href = authorization_url
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Could not start payment.')
      setLoading(false)
    }
  }

  return (
    <button type="button" onClick={handlePay} disabled={loading} className={className}>
      {loading ? 'Opening…' : label}
    </button>
  )
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="mr-skel" aria-hidden="true" />
      ))}
    </>
  )
}

// The one-line note at the foot of the panel: deposit for students, verification or payout for listers.
export function FootStrip({ o }: { o: Overview }) {
  if (o.isStudent) {
    if (o.loading.reservations) return null
    return o.held.length > 0 ? (
      <p className="mr-strip">
        <span>
          <b>{money(o.heldTotal)} deposit held</b>
          {o.held.length === 1 && o.held[0].listing_id?.title ? ` for ${o.held[0].listing_id.title}` : ` for ${o.held.length} spaces`} until you confirm move-in.
        </span>
        <Link href="/dashboard/secured">Secured spaces</Link>
      </p>
    ) : (
      <p className="mr-strip">
        <span>Want to skip agency fees? <b>See rooms listed by owners.</b></span>
        <Link href="/listings?direct_owner_only=true">No-agent rooms</Link>
      </p>
    )
  }
  if (o.loading.verification || o.loading.reservations) return null
  const status = o.verificationStatus
  if (status !== 'verified') {
    return (
      <p className="mr-strip">
        <span>
          {status === 'pending' ? (
            <><b>Verification is under review.</b> We&rsquo;ll email you when it&rsquo;s done.</>
          ) : status === 'suspended' ? (
            <><b>Verification needs resubmitting.</b> Verification is required before publishing.</>
          ) : (
            <><b>Get verified</b> to publish your first room.</>
          )}
        </span>
        <Link href="/dashboard/verify">{status === 'pending' ? 'See status' : 'Get verified'}</Link>
      </p>
    )
  }
  return (
    <p className="mr-strip">
      <span>
        {o.held.length > 0 ? (
          <><b>{money(o.heldTotal)} held</b> for {o.held.length} secured space{o.held.length === 1 ? '' : 's'}. It pays out after move-in.</>
        ) : (
          <>Your account is verified. Add your next room.</>
        )}
      </span>
      {o.held.length ? <Link href="/dashboard/payout">Payout account</Link> : <Link href="/dashboard/listings/new">List a room</Link>}
    </p>
  )
}
