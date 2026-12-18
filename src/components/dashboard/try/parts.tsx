'use client'

import Link from 'next/link'
import { useState } from 'react'
import { api } from '@/lib/api'
import { ago, lastMessage, money, otherParty, type ConversationItem, type Overview } from './overview-data'

export function Photo({ src, alt = '', className }: { src?: string | null; alt?: string; className?: string }) {
  if (!src) return <span className={`ph ${className || ''}`} aria-hidden="true" />
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" className={className} />
}

export function PayNowButton({ listingId }: { listingId: string }) {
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
    <button type="button" onClick={handlePay} disabled={loading} className="tr-act">
      {loading ? 'Opening…' : 'Pay fee →'}
    </button>
  )
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="tr-skel" aria-hidden="true" />
      ))}
    </>
  )
}

export function MessageRows({ conversations, isStudent, loading, limit = 3 }: { conversations: ConversationItem[]; isStudent: boolean; loading: boolean; limit?: number }) {
  if (loading) return <Skeleton rows={2} />
  if (!conversations.length) return <p className="tr-empty">{isStudent ? 'No conversations yet.' : 'No student messages yet.'}</p>
  return (
    <>
      {conversations.slice(0, limit).map((c) => {
        const name = otherParty(c, isStudent)
        const last = lastMessage(c)
        return (
          <Link key={c._id} href="/messages" className="tr-row">
            <span className="tr-av" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
            <span className="tr-row-main">
              <span className="tr-row-t">{name}</span>
              <span className="tr-row-s">{last?.content || c.listing_id?.title || ''}</span>
            </span>
            <span className="tr-tag">{ago(c.last_message_at || last?.created_at)}</span>
          </Link>
        )
      })}
    </>
  )
}

// The one-line note at the foot of each layout: deposit for students, verification or payout for listers.
export function FootStrip({ o }: { o: Overview }) {
  if (o.isStudent) {
    if (o.loading.reservations) return null
    return o.held.length > 0 ? (
      <p className="tr-strip">
        <span>
          <b>{money(o.heldTotal)} deposit held</b>
          {o.held.length === 1 && o.held[0].listing_id?.title ? ` for ${o.held[0].listing_id.title}` : ` for ${o.held.length} spaces`} until you confirm move-in.
        </span>
        <Link href="/dashboard/secured">Secured spaces</Link>
      </p>
    ) : (
      <p className="tr-strip">
        <span>Want to skip agency fees? <b>See rooms listed by owners.</b></span>
        <Link href="/listings?direct_owner_only=true">No-agent rooms</Link>
      </p>
    )
  }
  if (o.loading.verification || o.loading.reservations) return null
  const status = o.verificationStatus
  if (status !== 'verified') {
    return (
      <p className="tr-strip">
        <span>
          {status === 'pending' ? (
            <><b>Verification is under review.</b> We&rsquo;ll email you when it&rsquo;s done.</>
          ) : status === 'suspended' ? (
            <><b>Verification needs resubmitting.</b> Students see unverified listers last.</>
          ) : (
            <><b>Get verified</b> to earn the trust badge and rank higher.</>
          )}
        </span>
        <Link href="/dashboard/verify">{status === 'pending' ? 'See status' : 'Get verified'}</Link>
      </p>
    )
  }
  return (
    <p className="tr-strip">
      <span>
        {o.held.length > 0 ? (
          <><b>{money(o.heldTotal)} held</b> for {o.held.length} secured space{o.held.length === 1 ? '' : 's'}. It pays out after move-in.</>
        ) : (
          <>Add your bank details so deposits can pay out after move-in.</>
        )}
      </span>
      <Link href="/dashboard/payout">Payout account</Link>
    </p>
  )
}
