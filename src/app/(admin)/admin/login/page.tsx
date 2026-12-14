'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import AuthShell, { AuthButton, AuthError } from '@/components/auth/AuthShell'
import '@/app/(auth)/auth.css'

// Admin sign in in the same roofline shell as the public log in. Same call and the same admin-only check as before.
export default function AdminLoginPage() {
  const router = useRouter()
  const { setAuth } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { token, user } = await api.auth.login({ email, password }) as { token: string; user: { id: string; full_name: string; email: string; role: string } }
      if (user.role !== 'admin') {
        setError('Access denied. This portal is for admins only.')
        setLoading(false)
        return
      }
      setAuth(token, user)
      router.push('/admin')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell aside={<span className="au-tag">Admin · <b>staff only</b></span>}>
      <p className="au-step">Admin</p>
      <h1 className="au-title">Staff sign in.</h1>
      <p className="au-sub">For the Spacia team. Everyone else can <Link href="/login" className="au-link">log in here</Link>.</p>

      <AuthError message={error} />

      <form className="au-form" onSubmit={handleSubmit}>
        <label className="au-field">
          <span className="au-label">Email</span>
          <input className="au-input" type="email" autoComplete="email" placeholder="admin@spacia.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        </label>
        <label className="au-field">
          <span className="au-label">Password</span>
          <input className="au-input" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        <AuthButton loading={loading} loadingText="Signing in…">Sign in <span aria-hidden="true">→</span></AuthButton>
      </form>
    </AuthShell>
  )
}
