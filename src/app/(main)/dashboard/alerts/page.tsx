'use client'

import { FormEvent, useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import useSWR from 'swr'
import { ArrowUpRight, Bell, CheckCheck, CircleCheck } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import RequireAuth from '@/components/auth/RequireAuth'
import DashboardShell from '@/components/dashboard/DashboardShell'
import { request } from '@/lib/api'
import { schoolUrl } from '@/lib/directory'

interface Preference {
  code: string
  frequency: 'instant' | 'weekly' | 'off'
  roomType: string
  maxRent: number
}

interface Alert {
  id: string
  code: string
  createdAt: string
  read: boolean
  room: { id: string; title: string; photo: string; rent: number; minutes: number; tour: boolean } | null
}

const field = 'mt-2 block w-full min-w-0 rounded-md border border-line bg-paper p-3 text-base text-ink'

function Settings({ pref, verified, refresh }: { pref: Preference; verified: boolean; refresh: () => Promise<void> }) {
  const [frequency, setFrequency] = useState(pref.frequency)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [confirm, setConfirm] = useState(false)
  async function save(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    setBusy(true)
    setMessage('')
    const code = encodeURIComponent(pref.code)
    try {
      if (event) {
        const form = new FormData(event.currentTarget)
        await request('/alerts/preferences/' + code, { method: 'PATCH', body: JSON.stringify({
          frequency, maxRent: Number(form.get('rent')), roomType: form.get('roomType'),
        }) })
        setMessage('Saved')
      } else {
        await request('/schools/interest/' + code, { method: 'DELETE' })
      }
      await refresh()
    } catch (e) { setMessage((e as Error).message) }
    finally { setBusy(false) }
  }
  return (
    <form id={pref.code} onSubmit={save} className="scroll-mt-24 border-t border-line py-6" onChange={() => setMessage('')}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link className="inline-flex items-center gap-1 text-lg font-semibold" href={schoolUrl(pref.code)}>
          {pref.code}<ArrowUpRight className="size-4" />
        </Link>
        {confirm ? (
          <div className="flex gap-4 text-sm">
            <button type="button" onClick={() => setConfirm(false)}>Cancel</button>
            <button type="button" disabled={busy} onClick={() => save()} className="font-semibold underline">Stop all {pref.code} alerts</button>
          </div>
        ) : <button type="button" className="text-sm underline underline-offset-4" onClick={() => setConfirm(true)}>Remove school</button>}
      </div>
      <div className="grid gap-4 text-sm sm:grid-cols-3">
        <label className="min-w-0">Email alerts
          <select className={field} value={frequency} onChange={e => setFrequency(e.target.value as Preference['frequency'])}>
            <option value="off">Off · In-app only</option>
            <option disabled={!verified} value="instant">Instant</option>
            <option disabled={!verified} value="weekly">Weekly</option>
          </select>
        </label>
        <label className="min-w-0">Max yearly rent (₦)
          <input type="number" min="1" max="9007199254740991" step="1" inputMode="numeric" className={field}
            name="rent" placeholder="Any budget" defaultValue={pref.maxRent || ''} />
        </label>
        <label className="min-w-0">Room type
          <select className={field} name="roomType" defaultValue={pref.roomType}>
            <option value="">Any room</option>
            <option value="single_room">Single room</option>
            <option value="self_contain">Self-contain</option>
            <option value="mini_flat">Mini flat</option>
            <option value="flat">Flat</option>
            <option value="shared_room">Shared room</option>
          </select>
        </label>
      </div>
      {frequency === 'weekly' && <p className="mt-3 text-sm text-ink-muted">Monday mornings, Lagos time, when there are new matches.</p>}
      <div className="mt-4 flex items-center gap-4">
        <button className="db-btn" disabled={busy}>{busy ? 'Saving...' : 'Save preferences'}</button>
        <span role="status" className="text-sm">{message}</span>
      </div>
    </form>
  )
}

function AlertCenter() {
  const { user } = useAuth()
  const [before, setBefore] = useState<string[]>([])
  const cursor = before.at(-1)
  const [message, setMessage] = useState('')
  const [settings, setSettings] = useState(false)
  const { data, error, mutate } = useSWR(['alerts', user?.id, cursor],
    () => request<{ items: Alert[]; more: boolean; unread: number }>('/alerts' + (cursor ? '?before=' + cursor : '')),
    { refreshInterval: 30000 })
  const preferences = useSWR(['preferences', user?.id],
    () => request<{ preferences: Preference[]; verified: boolean }>('/alerts/preferences'))
  useEffect(() => {
    const code = window.location.hash.slice(1)
    if (!code) return
    setSettings(true)
    if (settings && preferences.data) document.getElementById(code)?.scrollIntoView({ block: 'start' })
  }, [preferences.data, settings])

  async function mark(id: string) {
    setMessage('')
    try {
      await request('/alerts/read/' + id, { method: 'PATCH', keepalive: true })
      window.dispatchEvent(new Event('room-alerts-read'))
      await mutate()
    } catch (e) { setMessage((e as Error).message) }
  }

  function switchTab(value: boolean) {
    window.history.replaceState(null, '', window.location.pathname)
    setSettings(value)
  }

  return (
    <DashboardShell title="Room alerts" description={data?.unread ? data.unread + ' unread' : 'New matches near your schools.'}
      actions={<Link href="/schools" className="db-btn-ghost">Browse schools</Link>}>
      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button aria-pressed={!settings} onClick={() => switchTab(false)} className={settings ? 'text-ink-muted' : 'font-semibold underline underline-offset-8'}>Inbox</button>
        <button aria-pressed={settings} onClick={() => switchTab(true)} className={!settings ? 'text-ink-muted' : 'font-semibold underline underline-offset-8'}>Preferences</button>
        {!settings && !!data?.unread && <button className="ml-auto inline-flex items-center gap-1 text-sm" onClick={() => mark('all')}>
          <CheckCheck className="size-4" />Mark all read
        </button>}
      </div>
      {message && <p role="alert">{message}</p>}
      {settings ? (
        preferences.error ? <button onClick={() => preferences.mutate()}>Retry loading preferences</button> :
        !preferences.data ? <p>Loading preferences...</p> :
        !preferences.data.preferences.length ? <Empty /> :
        <>
          {!preferences.data.verified && <p className="mb-5 text-sm">Verify your email to receive alerts. <Link className="underline" href="/check-email">Check verification</Link></p>}
          {preferences.data.preferences.map(pref => <Settings key={pref.code} pref={pref} verified={preferences.data!.verified}
            refresh={async () => { await preferences.mutate() }} />)}
        </>
      ) : error ? <button onClick={() => mutate()}>Retry loading alerts</button> : !data ? <p>Loading alerts...</p> : (
        <>
          {!data.items.length && <Empty following={!!preferences.data?.preferences.length} />}
          {data.items.map(({ id, createdAt, code, read, room }) => (
            <article key={id} className="flex items-center gap-3 border-t border-line py-5 sm:gap-5">
              <Link className="flex min-w-0 grow items-center gap-3 sm:gap-5" href={room ? '/listings/' + room.id : schoolUrl(code)}
                onClick={() => { if (!read) void mark(id) }}>
                {room?.photo && <Image unoptimized src={room.photo} alt="" width={120} height={90}
                  className="size-16 shrink-0 rounded-md object-cover sm:h-24 sm:w-32" />}
                <div className="min-w-0">
                  <p className="text-xs text-ink-muted">{!read && <span className="mr-2 font-semibold text-[var(--mo-signal)]">New</span>}
                    {code} · {new Date(createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                  <h2 className="mt-1 break-words text-base font-semibold sm:text-lg">{room?.title ?? 'Listing no longer available'}</h2>
                  {room && <p className="mt-1 text-sm text-ink-muted">₦{room.rent.toLocaleString('en-NG')}/year · {room.minutes} min walk{room.tour && ' · 360° tour'}</p>}
                </div>
              </Link>
              {!read && <button aria-label={'Mark read: ' + (room?.title || code)} title="Mark read" className="p-2" onClick={() => mark(id)}>
                <CircleCheck className="size-5" />
              </button>}
            </article>
          ))}
          <div className="mt-5 flex gap-4">
            {cursor && <button className="db-btn-ghost" onClick={() => setBefore(before.slice(0, -1))}>Newer</button>}
            {data.more && <button className="db-btn-ghost" onClick={() => setBefore([...before, data.items[data.items.length - 1].id])}>Older</button>}
          </div>
        </>
      )}
    </DashboardShell>
  )
}

function Empty({ following = false }: { following?: boolean }) {
  return (
    <div className="border-t border-line py-12">
      <Bell className="mb-4 size-6" />
      <p className="mb-4 text-lg font-medium">{following ? 'No new matches yet.' : 'No schools followed yet.'}</p>
      <Link href="/schools" className="underline underline-offset-4">Find a school</Link>
    </div>
  )
}

export default function AlertsPage() {
  return <RequireAuth role="student"><AlertCenter /></RequireAuth>
}
