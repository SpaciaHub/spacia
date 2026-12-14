'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import AuthShell from '@/components/auth/AuthShell'
import { API_BASE_URL } from '@/lib/api'
import '@/app/(auth)/auth.css'

function VerifyEmailContent() {
  const params = useSearchParams()
  const token = params.get('token')
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')

  useEffect(() => {
    if (!token) { setStatus('error'); return }
    fetch(`${API_BASE_URL}/auth/verify-email?token=${token}`)
      .then((r) => r.json())
      .then((data) => setStatus(data.message === 'Email verified' ? 'success' : 'error'))
      .catch(() => setStatus('error'))
  }, [token])

  return (
    <AuthShell progress={status === 'loading' ? 0.4 : 1}>
      <Status status={status} />
    </AuthShell>
  )
}

function Status({ status }: { status: 'loading' | 'success' | 'error' }) {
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
        <p className="au-ok">Your account is active. Find a room, save it, and ask for a viewing.</p>
        <Link href="/dashboard" className="au-btn">Go to dashboard</Link>
      </>
    )
  }

  return (
    <>
      <p className="au-step">Email</p>
      <h1 className="au-title">This link has <em>expired.</em></h1>
      <p className="au-ok">It may have been used already. Log in and we&apos;ll show you how to get a fresh one.</p>
      <Link href="/dashboard" className="au-btn">Go to dashboard</Link>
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
