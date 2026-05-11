'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle, XCircle } from 'lucide-react'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

function VerifyEmailContent() {
  const params = useSearchParams()
  const token = params.get('token')
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')

  useEffect(() => {
    if (!token) { setStatus('error'); return }
    fetch(`${BASE_URL}/auth/verify-email?token=${token}`)
      .then((r) => r.json())
      .then((data) => setStatus(data.message === 'Email verified' ? 'success' : 'error'))
      .catch(() => setStatus('error'))
  }, [token])

  if (status === 'loading') {
    return (
      <>
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-zinc-400 text-sm">Verifying your email…</p>
      </>
    )
  }

  if (status === 'success') {
    return (
      <>
        <div className="w-16 h-16 bg-green-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="w-8 h-8 text-green-400" />
        </div>
        <h1 className="text-xl font-bold text-white mb-2">Email verified!</h1>
        <p className="text-zinc-400 text-sm mb-6">Your account is now active. You can start using Spacia.</p>
        <Link href="/dashboard" className="block w-full bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors">
          Go to dashboard
        </Link>
      </>
    )
  }

  return (
    <>
      <div className="w-16 h-16 bg-red-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6">
        <XCircle className="w-8 h-8 text-red-400" />
      </div>
      <h1 className="text-xl font-bold text-white mb-2">Link invalid or expired</h1>
      <p className="text-zinc-400 text-sm mb-6">This verification link has already been used or has expired.</p>
      <Link href="/dashboard" className="block w-full bg-zinc-800 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-zinc-700 transition-colors">
        Go to dashboard
      </Link>
    </>
  )
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 w-full max-w-md text-center">
        <Suspense fallback={
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
        }>
          <VerifyEmailContent />
        </Suspense>
      </div>
    </div>
  )
}
