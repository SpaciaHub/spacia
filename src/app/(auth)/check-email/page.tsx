'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { api } from '@/lib/api'
import Link from 'next/link'
import AuthShell from '@/components/auth/AuthShell'

function CheckEmailContent() {
  const params = useSearchParams()
  const [retry, setRetry] = useState(params.get('retry') === '1')
  const { user } = useAuth()
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  async function resend() {
    setBusy(true)
    try {
      const response = await api.auth.resendVerification()
      setRetry(false)
      setNotice(response.message)
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not send email.')
    } finally { setBusy(false) }
  }
  return (
    <AuthShell aside={!user && <Link href="/login" className="au-link">Log in</Link>}>
      <p className="au-step">One more step</p>
      {retry ? (
        <>
          <h1 className="au-title">Account <em>created.</em></h1>
          <p className="au-ok" role="alert">We couldn’t confirm sending your verification link. Check your inbox first, then retry here. You don’t need to sign up again.</p>
        </>
      ) : <>
      <h1 className="au-title">Check your <em>inbox.</em></h1>
      <p className="au-ok">
        Look for a link from Spacia. <strong>Open it to verify your account.</strong> Nothing there? Check your spam or promotions folder.
      </p>
      </>}
      {user && <button type="button" disabled={busy} onClick={resend} className="au-link">{busy ? 'Sending…' : 'Resend verification link'}</button>}
      {notice && <p role="status" className="au-ok">{notice}</p>}
      {user?.role === 'agent' || user?.role === 'landlord' ?
        <Link href="/dashboard/verify" className="au-btn">Continue verification</Link> :
        <Link href="/dashboard" className="au-btn">Continue to dashboard</Link>}
    </AuthShell>
  )
}

export default function CheckEmailPage() {
  return <Suspense><CheckEmailContent /></Suspense>
}
