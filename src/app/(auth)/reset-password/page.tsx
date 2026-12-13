'use client'

import Link from 'next/link'
import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { api } from '@/lib/api'
import AuthShell, { AuthButton, AuthError } from '@/components/auth/AuthShell'

function ResetPasswordForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    if (!token) setError('Invalid reset link. Please request a new one.')
  }, [token])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password !== confirm) {
      setError('Passwords do not match')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    setError('')
    setLoading(true)
    try {
      await api.auth.resetPassword(token!, password)
      setDone(true)
      setTimeout(() => router.push('/login'), 3000)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Reset failed')
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <>
        <h1 className="au-title">Password <em>reset.</em></h1>
        <p className="au-ok">Taking you to log in…</p>
      </>
    )
  }

  return (
    <>
      <h1 className="au-title">Choose a new <em>password.</em></h1>
      <AuthError message={error} />
      <form className="au-form" onSubmit={handleSubmit}>
        <label className="au-field">
          <span className="au-label">New password</span>
          <input className="au-input" type="password" autoComplete="new-password" placeholder="8+ characters" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
        </label>
        <label className="au-field">
          <span className="au-label">Confirm password</span>
          <input className="au-input" type="password" autoComplete="new-password" placeholder="Repeat password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        </label>
        <AuthButton loading={loading} disabled={!token} loadingText="Resetting…">Reset password</AuthButton>
      </form>
    </>
  )
}

export default function ResetPasswordPage() {
  return (
    <AuthShell aside={<Link href="/login" className="au-link">Back to log in</Link>}>
      <p className="au-step">Reset password</p>
      <Suspense fallback={<span className="au-spin" aria-hidden="true" />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  )
}
