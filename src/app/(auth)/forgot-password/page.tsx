'use client'

import Link from 'next/link'
import { useState } from 'react'
import { api } from '@/lib/api'
import AuthShell, { AuthButton, AuthError } from '@/components/auth/AuthShell'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await api.auth.forgotPassword(email)
      setSent(true)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell aside={<Link href="/login" className="au-link">Back to log in</Link>}>
      <p className="au-step">Reset password</p>
      {sent ? (
        <>
          <h1 className="au-title">Check your <em>inbox.</em></h1>
          <p className="au-ok">If an account exists for <strong>{email}</strong>, a reset link is on its way.</p>
          <div className="au-foot"><Link href="/login" className="au-link">Back to log in</Link><span /></div>
        </>
      ) : (
        <>
          <h1 className="au-title">Forgot your <em>password?</em></h1>
          <p className="au-sub">We&apos;ll email you a link to choose a new one.</p>
          <AuthError message={error} />
          <form className="au-form" onSubmit={handleSubmit}>
            <label className="au-field">
              <span className="au-label">Email</span>
              <input className="au-input" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            </label>
            <AuthButton loading={loading} loadingText="Sending…">Send reset link</AuthButton>
          </form>
        </>
      )}
    </AuthShell>
  )
}
