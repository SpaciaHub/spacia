'use client'

import Link from 'next/link'
import { useState } from 'react'
import RooflinePage from '@/components/roofline/RooflinePage'
import { request } from '@/lib/api'

export default function Unsubscribe() {
  const [status, setStatus] = useState('ready')
  const [error, setError] = useState('')
  async function stop() {
    setStatus('busy')
    setError('')
    try {
      await request('/alerts/unsubscribe', { method: 'POST', body: JSON.stringify({ token: window.location.hash.slice(1) }) })
      setStatus('done')
    } catch (e) {
      setError((e as Error).message)
      setStatus('ready')
    }
  }
  return (
    <RooflinePage eyebrow="Room alerts" title={status === 'done' ? 'Unsubscribe request processed.' : 'Stop emails for this school?'}
      description="Your in-app alerts and other schools will stay the same.">
      {error && <p role="alert">{error}</p>}
      {status !== 'done' && <button disabled={status === 'busy'} className="db-btn" onClick={stop}>Unsubscribe</button>}
      <Link className="ml-4 underline" href="/dashboard/alerts">Manage alerts</Link>
    </RooflinePage>
  )
}
