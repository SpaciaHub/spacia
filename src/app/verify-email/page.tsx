'use client'

import { useAuth } from '@/context/AuthContext'
import { useEffect, useRef, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import AuthShell from '@/components/auth/AuthShell'
import { API_BASE_URL } from '@/lib/api'
import '@/app/(auth)/auth.css'

function VerifyEmailContent() {
  const params = useSearchParams()
  const token = params.get('token')
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')

  const attempted = useRef<string | null>(null)
  useEffect(() => {
    if (!token || attempted.current === token) return
    attempted.current = token
    fetch(`${API_BASE_URL}/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((data) => setStatus(data.message === 'Email verified' ? 'success' : 'error'))
      .catch(() => setStatus('error'))
  }, [token])

  return (
    <AuthShell progress={status === 'loading' ? 0.4 : 1}>
      <Status status={token ? status : 'error'} />
    </AuthShell>
  )
}

function Status({ status }: { status: 'loading' | 'success' | 'error' }) {
  const { user } = useAuth()
  const listing = user?.role === 'landlord' || user?.role === 'agent'
  if (status === 'loading') {
    return (
      <>
        <p className="au-step">Email</p>
        <h1 className="au-title">Checking your <em>link…</em></h1>
        <p className="au-sub">This only takes a moment.</p>
      </>
    )
  }

  if (status === 'success') {
    return (
      <>
        <p className="au-step">Email verified</p>
        <h1 className="au-title">You&apos;re <em>in.</em></h1>
        <p className="au-ok">{listing ? 'Your email is confirmed. Complete your identity check to list a room.' : 'Your email is confirmed.'}</p>
        <Link href={listing ? '/dashboard/verify' : '/dashboard'} className="au-btn">{listing ? 'Continue verification' : 'Go to dashboard'}</Link>
      </>
    )
  }

  return (
    <>
      <p className="au-step">Email</p>
      <h1 className="au-title">We couldn’t <em>verify this link.</em></h1>
      <p className="au-ok">It may have been used already. Log in and we&apos;ll show you how to get a fresh one.</p>
      <Link href={user ? '/check-email' : '/login'} className="au-btn">{user ? 'Request a new link' : 'Log in'}</Link>
    </>
  )
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<AuthShell progress={0.4}><p className="au-step">Email</p><h1 className="au-title">Checking your <em>link…</em></h1></AuthShell>}>
      <VerifyEmailContent />
    </Suspense>
  )
}
