'use client'

import Link from 'next/link'
import { useState } from 'react'
import useSWR from 'swr'
import { useAuth } from '@/context/AuthContext'
import { request } from '@/lib/api'

export default function SchoolInterest({ code }: { code: string }) {
  const { user, loading } = useAuth()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const { data, mutate, error } = useSWR(user?.role === 'student' ? ['school-interest', user.id] : null,
    () => request<string[]>('/schools/interest'))
  if (loading) return null
  if (user?.role === 'agent' || user?.role === 'landlord') {
    return <Link className="db-btn mt-5" href={'/dashboard/listings/new?school=' + encodeURIComponent(code)}>List near {code}</Link>
  }
  if (user && user.role !== 'student') return null
  if (!user) return <Link href="/login" className="mt-4 inline-block underline">Log in to register interest</Link>
  const active = data?.includes(code)
  async function toggle() {
    setBusy(true)
    setMessage('')
    try {
      await request('/schools/interest/' + encodeURIComponent(code), { method: active ? 'DELETE' : 'PUT' })
      await mutate()
    } catch (e) { setMessage((e as Error).message) }
    finally { setBusy(false) }
  }
  return (
    <div className="mt-4">
      <button type="button" className="rounded-md bg-ink px-4 py-3 text-sm text-paper disabled:opacity-60"
        aria-pressed={!!active} disabled={busy || (!data && !error)} onClick={error ? () => mutate() : toggle}>
        {error ? 'Retry' : active ? 'Interest registered · Remove' : 'Register interest in ' + code}
      </button>
      {active && <Link className="ml-4 inline-block py-3 underline underline-offset-4" href={'/dashboard/alerts#' + code}>Set up email alerts</Link>}
      {message && <p role="alert">{message}</p>}
    </div>
  )
}
