'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { api } from '@/lib/api'
import { Roof } from '@/components/roofline/RooflinePage'
import '@/app/(auth)/auth.css'

// Back from checkout. One calm column under the roofline: confirming, then live or not.
function PaymentCallbackContent() {
  const searchParams = useSearchParams()
  const reference = searchParams.get('reference') || searchParams.get('trxref')
  const [status, setStatus] = useState<'loading' | 'live' | 'paid' | 'processing' | 'failed'>('loading')
  const [listingId, setListingId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    async function verify(attempt: number) {
      if (!reference) { setStatus('failed'); return }
      try {
        const result = await api.payments.verify(reference) as { listing_id?: string; state: 'live' | 'paid' | 'processing' | 'failed' }
        if (cancelled) return
        if (result.state === 'processing' && attempt < 5) {
          timer = setTimeout(() => void verify(attempt + 1), 2500)
          return
        }
        setListingId(result.listing_id ?? null)
        setStatus(result.state)
      } catch {
        if (!cancelled) setStatus('failed')
      }
    }
    void verify(0)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [reference])

  if (status === 'loading') return <Confirming />

  if (status === 'live' || status === 'paid') {
    return (
      <>
        <p className="au-step">Listing fee paid</p>
        <h1 className="au-title">{status === 'live' ? 'Your listing is live.' : 'Your listing isn’t live yet.'}</h1>
        <p className="au-ok">{status === 'live' ? 'Students can find it now.' : 'Check your listing and verification status. You’ve already paid.'}</p>
        {listingId && status === 'live' ? (
          <>
            <Link href={`/listings/${listingId}`} className="au-btn">See your listing</Link>
            <div className="au-foot"><Link href="/dashboard" className="au-link">Go to dashboard</Link><span /></div>
          </>
        ) : (
          <Link href="/dashboard" className="au-btn">Go to dashboard</Link>
        )}
      </>
    )
  }

  return (
    <>
      <h1 className="au-title">{status === 'processing' ? 'Payment pending' : 'Payment unconfirmed'}</h1>
      <p className="au-ok">Check your dashboard before paying again.</p>
      <Link href="/dashboard" className="au-btn">Back to dashboard</Link>
    </>
  )
}

function Confirming() {
  return (
    <>
      <p className="au-step">Payment</p>
      <h1 className="au-title">Confirming your <em>payment…</em></h1>
      <p className="au-sub">Keep this page open. It only takes a moment.</p>
      <span className="au-spin" style={{ display: 'block', marginTop: 28, width: 22, height: 22, color: 'var(--mo-signal)' }} aria-hidden="true" />
    </>
  )
}

export default function PaymentCallbackPage() {
  return (
    <div className="pb-10">
      <Roof />
      <div className="au-main" style={{ paddingTop: 36 }}>
        <div className="au-col" aria-live="polite">
          <Suspense fallback={<Confirming />}>
            <PaymentCallbackContent />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
