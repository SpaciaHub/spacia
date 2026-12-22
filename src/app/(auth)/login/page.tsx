'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import AuthShell, { AuthButton, AuthError } from '@/components/auth/AuthShell'

export default function LoginPage() {
  const router = useRouter()
  const { user, loading: authLoading, setAuth, sessionExpired } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (authLoading || !user) return
    router.replace(user.role === 'admin' ? '/admin' : '/dashboard')
  }, [authLoading, router, user])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { token, user } = await api.auth.login({ email, password }) as { token: string; user: { id: string; full_name: string; email: string; role: string } }
      setAuth(token, user)
      if (user.role === 'admin') router.push('/admin')
      else router.push('/dashboard')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell aside={<span className="au-muted">New here? <Link href="/signup" className="au-link">Create an account</Link></span>}>
      <p className="au-step">Log in</p>
      <h1 className="au-title">Welcome back.</h1>

      <AuthError message={error || (sessionExpired ? 'Your session expired. Please log in again.' : '')} />

      <form className="au-form" onSubmit={handleSubmit}>
        <label className="au-field">
          <span className="au-label">Email</span>
          <input className="au-input" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </label>
        <label className="au-field">
          <span className="au-label">Password</span>
          <input className="au-input" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <div className="au-row" style={{ justifyContent: 'flex-end' }}>
          <Link href="/forgot-password" className="au-link">Forgot password?</Link>
        </div>
        <AuthButton loading={loading} loadingText="Logging in…">Log in <span aria-hidden="true">→</span></AuthButton>
      </form>
    </AuthShell>
  )
}
