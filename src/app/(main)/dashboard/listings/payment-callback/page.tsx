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
  const [status, setStatus] = useState<'loading' | 'success' | 'failed'>('loading')
  const [listingId, setListingId] = useState<string | null>(null)

  useEffect(() => {
    if (!reference) {
      setStatus('failed')
      return
    }
    api.payments.verify(reference)
      .then((data: unknown) => {
        const result = data as { listing_id?: string }
        setListingId(result.listing_id ?? null)
        setStatus('success')
      })
      .catch(() => setStatus('failed'))
  }, [reference])

  if (status === 'loading') return <Confirming />

  if (status === 'success') {
    return (
      <>
        <p className="au-step">Listing fee paid</p>
        <h1 className="au-title">Your listing is <em>live.</em></h1>
        <p className="au-ok">Students can find it now. Your order reference will be emailed to you.</p>
        {listingId ? (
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
      <p className="au-step" style={{ color: 'var(--ls-bad)' }}>Payment not completed</p>
      <h1 className="au-title">That didn&apos;t <em>go through.</em></h1>
      <p className="au-ok">Your listing is saved as a draft. You can pay again from your dashboard when you&apos;re ready.</p>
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
