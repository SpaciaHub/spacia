'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { api } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { UserRole } from '@/types'
import AuthShell, { AuthButton, AuthError } from '@/components/auth/AuthShell'

const SCHOOLS = [
  { value: 'UNILAG', name: 'University of Lagos' },
  { value: 'UI', name: 'University of Ibadan' },
  { value: 'OAU', name: 'Obafemi Awolowo University' },
  { value: 'ABU', name: 'Ahmadu Bello University' },
  { value: 'UNN', name: 'University of Nigeria, Nsukka' },
]

type Step = 'role' | 'name' | 'email' | 'phone' | 'school' | 'password'

export default function SignupPage() {
  const router = useRouter()
  const reduce = useReducedMotion()
  const { user, loading: authLoading, setAuth } = useAuth()
  const [listerOnly, setListerOnly] = useState(false)
  const [role, setRole] = useState<UserRole>('student')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [university, setUniversity] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [index, setIndex] = useState(0)
  const [dir, setDir] = useState(1)
  const justSignedUp = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const requested = params.get('role')
    setListerOnly(requested === 'lister')
    if (requested === 'landlord' || requested === 'agent') {
      setRole(requested)
      setIndex(1)
    }
  }, [])

  useEffect(() => {
    if (authLoading || !user || justSignedUp.current) return

    const params = new URLSearchParams(window.location.search)
    if (['landlord', 'agent', 'lister'].includes(params.get('role') || '')) {
      router.replace(user.role === 'student' ? '/dashboard' : '/dashboard/listings/new')
      return
    }

    router.replace(user.role === 'admin' ? '/admin' : '/dashboard')
  }, [authLoading, router, user])

  const steps: Step[] = role === 'student'
    ? ['role', 'name', 'email', 'phone', 'school', 'password']
    : ['role', 'name', 'email', 'phone', 'password']
  const step = steps[Math.min(index, steps.length - 1)]
  const isLast = index >= steps.length - 1

  useEffect(() => {
    inputRef.current?.focus()
  }, [step])

  function go(delta: number) {
    setError('')
    setDir(delta)
    setIndex((i) => Math.max(0, Math.min(steps.length - 1, i + delta)))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!isLast) {
      go(1)
      return
    }
    setError('')
    setLoading(true)
    try {
      const body: Record<string, unknown> = { full_name: fullName, email, phone, password, role }
      if (role === 'student' && university) body.university = university
      const { token, user, verification_email } = await api.auth.signup(body) as { token: string; verification_email?: string; user: { id: string; full_name: string; email: string; role: string } }
      justSignedUp.current = true
      setAuth(token, user)
      router.push(verification_email === 'unconfirmed' ? '/check-email?retry=1' : '/check-email')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Sign up failed')
    } finally {
      setLoading(false)
    }
  }

  const firstName = fullName.trim().split(/\s+/)[0]
  const n = String(index + 1).padStart(2, '0')
  const total = String(steps.length).padStart(2, '0')

  let title: React.ReactNode = null
  let body: React.ReactNode = null

  switch (step) {
    case 'role':
      title = listerOnly ? <>Who is <em>listing?</em></> : <>How will you use <em>Spacia?</em></>
      body = (
        <div className="au-choices">
          {([
            ['student', 'I’m a student', 'Find a room near my school'],
            ['landlord', 'I’m a landlord', 'List a home I own'],
            ['agent', 'I’m an agent', 'Manage listings for property owners'],
          ] as [UserRole, string, string][]).filter(([r]) => !listerOnly || r !== 'student').map(([r, label, hint]) => (
            <button key={r} type="button" className={`au-choice ${role === r ? 'on' : ''}`} onClick={() => { setRole(r); go(1) }}>
              <span><strong>{label}</strong><small>{hint}</small></span>
              <span className="k" aria-hidden="true">→</span>
            </button>
          ))}
        </div>
      )
      break
    case 'name':
      title = <>What&apos;s your <em>name?</em></>
      body = <input ref={inputRef} className="au-input big" type="text" autoComplete="name" placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
      break
    case 'email':
      title = <>{firstName ? `Hi ${firstName}. ` : ''}Your <em>email?</em></>
      body = <input ref={inputRef} className="au-input big" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
      break
    case 'phone':
      title = <>Your phone <em>number?</em></>
      body = <input ref={inputRef} className="au-input big" type="tel" autoComplete="tel" inputMode="tel" placeholder="080XXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} required />
      break
    case 'school':
      title = <>Where do you <em>study?</em></>
      body = (
        <div className="au-choices schools">
          {SCHOOLS.map((s) => (
            <button key={s.value} type="button" className={`au-choice ${university === s.value ? 'on' : ''}`} onClick={() => { setUniversity(s.value); go(1) }}>
              <span><strong>{s.value}</strong><small>{s.name}</small></span>
              <span className="k" aria-hidden="true">→</span>
            </button>
          ))}
        </div>
      )
      break
    case 'password':
      title = <>Choose a <em>password.</em></>
      body = <input ref={inputRef} className="au-input big" type="password" autoComplete="new-password" placeholder="6+ characters" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
      break
  }

  const isChoice = step === 'role' || step === 'school'

  return (
    <AuthShell
      progress={(index + 1) / steps.length}
      aside={<span className="au-muted">Have an account? <Link href="/login" className="au-link">Log in</Link></span>}
    >
      <form onSubmit={handleSubmit}>
        <AnimatePresence mode="wait" initial={false} custom={dir}>
          <motion.div
            key={step}
            custom={dir}
            initial={{ opacity: 0, x: reduce ? 0 : dir * 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: reduce ? 0 : dir * -28 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="au-step">{n} / {total} · Sign up</p>
            <h1 className="au-title">{title}</h1>
            <div className={isChoice ? '' : 'au-form'}>{body}</div>
          </motion.div>
        </AnimatePresence>

        <AuthError message={error} />

        {isLast ? (
          <AuthButton loading={loading} loadingText="Creating account…">Create account <span aria-hidden="true">→</span></AuthButton>
        ) : !isChoice ? (
          <AuthButton loadingText="">Continue <span aria-hidden="true">→</span></AuthButton>
        ) : null}

        <div className="au-foot">
          {index > 0 ? (
            <button type="button" className="au-link" onClick={() => go(-1)}>← Back</button>
          ) : <span />}
          {step === 'school' ? (
            <button type="button" className="au-link" onClick={() => { setUniversity(''); go(1) }}>Skip for now</button>
          ) : !isChoice ? (
            <span className="au-hint">Enter ↵</span>
          ) : null}
        </div>
      </form>
    </AuthShell>
  )
}
