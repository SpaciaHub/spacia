'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { api } from '@/lib/api'

function PaymentCallbackContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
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

  if (status === 'loading') {
    return (
      <div className="flex flex-col items-center gap-4">
        <div className="w-14 h-14 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-white font-semibold">Confirming your payment…</p>
        <p className="text-zinc-400 text-sm">Please wait, this takes a moment.</p>
      </div>
    )
  }

  if (status === 'success') {
    return (
      <div className="text-center">
        <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="text-white text-xl font-bold mb-1">Payment confirmed!</p>
        <p className="text-zinc-400 text-sm mb-6">Your listing is now live and visible to students.</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {listingId && (
            <Link
              href={`/listings/${listingId}`}
              className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors"
            >
              View your listing
            </Link>
          )}
          <Link
            href="/dashboard"
            className="border border-zinc-700 text-zinc-300 px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors"
          >
            Go to dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="text-center">
      <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
        <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </div>
      <p className="text-white text-xl font-bold mb-1">Payment failed</p>
      <p className="text-zinc-400 text-sm mb-6">
        We couldn&apos;t verify your payment. Your listing has been saved as a draft — you can retry payment from your dashboard.
      </p>
      <Link
        href="/dashboard"
        className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors"
      >
        Back to dashboard
      </Link>
    </div>
  )
}

export default function PaymentCallbackPage() {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-10 w-full max-w-md">
        <div className="mb-6 text-center">
          <Link href="/" className="text-2xl font-bold text-indigo-400">Spacia</Link>
        </div>
        <Suspense fallback={
          <div className="flex flex-col items-center gap-4">
            <div className="w-14 h-14 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-white font-semibold">Confirming your payment…</p>
          </div>
        }>
          <PaymentCallbackContent />
        </Suspense>
      </div>
    </div>
  )
}
