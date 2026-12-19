'use client'

import Link from 'next/link'
import { Bell } from 'lucide-react'
import { useEffect } from 'react'
import useSWR from 'swr'
import { useAuth } from '@/context/AuthContext'
import { request } from '@/lib/api'

export default function AlertBell() {
  const { user } = useAuth()
  const { data, mutate } = useSWR(user?.role === 'student' ? ['room-unread', user.id] : null,
    () => request<{ unread: number }>('/alerts?count=true'), { refreshInterval: 30000 })
  // The app header lives outside the dashboard's account-scoped SWR provider.
  useEffect(() => {
    function refresh() { void mutate() }
    window.addEventListener('room-alerts-read', refresh)
    return () => window.removeEventListener('room-alerts-read', refresh)
  }, [mutate])
  if (user?.role !== 'student') return null
  const count = data?.unread ?? 0
  return (
    <Link href="/dashboard/alerts" className="relative grid size-9 shrink-0 place-items-center text-ink hover:text-[var(--mo-signal)]"
      title="Room alerts" aria-label={count ? 'Room alerts, ' + count + ' unread' : 'Room alerts'}>
      <Bell className="size-5" />
      {count > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--mo-signal)] px-1 text-[11px] font-semibold text-[var(--mo-on-signal)]">{count > 99 ? '99+' : count}</span>}
    </Link>
  )
}
