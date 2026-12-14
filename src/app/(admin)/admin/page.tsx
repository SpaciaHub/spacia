'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import RequireAuth from '@/components/auth/RequireAuth'
import AdminFrame, { AdminListHead, AdminSkeleton } from '@/components/admin/AdminFrame'
import { greeting, todayLabel } from '@/components/dashboard/RooflineHome'
import { useAuth } from '@/context/AuthContext'
import { API_BASE_URL } from '@/lib/api'

interface Stats {
  users: number
  listings: number
  pending_verifications: number
  open_reports: number
}

function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`
}

function Row({ href, title, sub, tag, tone }: { href: string; title: string; sub: string; tag?: string; tone?: 'ok' | 'wait' | 'bad' | 'sig' }) {
  return (
    <Link href={href} className="db-row">
      <span className="db-row-main">
        <span className="db-row-t">{title}</span>
        <span className="db-row-s">{sub}</span>
      </span>
      {tag ? <span className={`db-tag ${tone || ''}`}>{tag}</span> : null}
      <span className="ad-arrow" aria-hidden="true">→</span>
    </Link>
  )
}

function AdminContent() {
  const { user } = useAuth()
  const [stats, setStats] = useState<Stats>({ users: 0, listings: 0, pending_verifications: 0, open_reports: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    fetch(`${API_BASE_URL}/admin/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const waiting = stats.pending_verifications + stats.open_reports
  const description = loading ? (
    'Checking what needs you today…'
  ) : waiting === 0 ? (
    <>Nothing is waiting on you. The queue and reports are both clear.</>
  ) : (
    <>
      {stats.pending_verifications > 0 ? <b>{plural(stats.pending_verifications, 'lister')} to verify</b> : null}
      {stats.pending_verifications > 0 && stats.open_reports > 0 ? ' and ' : null}
      {stats.open_reports > 0 ? <b>{plural(stats.open_reports, 'open report')}</b> : null}
      {' '}waiting on you.
    </>
  )

  const figs: { label: string; value: number; href: string; tone?: 'wait' | 'bad' }[] = [
    { label: 'Users', value: stats.users, href: '/admin/users' },
    { label: 'Active listings', value: stats.listings, href: '/admin/listings' },
    { label: 'To verify', value: stats.pending_verifications, href: '/admin/verifications', tone: stats.pending_verifications > 0 ? 'wait' : undefined },
    { label: 'Open reports', value: stats.open_reports, href: '/admin/reports', tone: stats.open_reports > 0 ? 'bad' : undefined },
  ]

  return (
    <AdminFrame
      eyebrow={`Admin · ${todayLabel()}`}
      title={greeting(user?.full_name)}
      description={description}
      actions={
        <Link href="/admin/launch" className="db-btn-ghost">
          Launch readiness <span aria-hidden="true">→</span>
        </Link>
      }
    >
      <div className="db-figs">
        {figs.map((f) => (
          <Link key={f.label} href={f.href} className="ad-figs-link">
            <div className="db-fig-l">{f.label}</div>
            <div className={`db-fig-v ${f.tone || ''}`}>{loading ? '–' : f.value.toLocaleString('en-NG')}</div>
          </Link>
        ))}
      </div>

      <div className="db-cols two">
        <section>
          <AdminListHead label="Needs you" />
          {loading ? (
            <AdminSkeleton rows={2} />
          ) : (
            <>
              <Row
                href="/admin/verifications"
                title="Verification queue"
                sub={stats.pending_verifications > 0 ? `${plural(stats.pending_verifications, 'landlord or agent', 'landlords and agents')} waiting for approval` : 'No one is waiting for approval'}
                tag={stats.pending_verifications > 0 ? `${stats.pending_verifications} new` : 'Clear'}
                tone={stats.pending_verifications > 0 ? 'wait' : 'ok'}
              />
              <Row
                href="/admin/reports"
                title="Reports"
                sub={stats.open_reports > 0 ? `${plural(stats.open_reports, 'report')} from students and listers` : 'No open reports'}
                tag={stats.open_reports > 0 ? `${stats.open_reports} open` : 'Clear'}
                tone={stats.open_reports > 0 ? 'bad' : 'ok'}
              />
            </>
          )}
        </section>

        <section>
          <AdminListHead label="Manage" />
          <Row href="/admin/launch" title="Launch readiness" sub="Supply, trust, media, payments and stale listings before launch" tag="Check" tone="sig" />
          <Row href="/admin/listings" title="Listings" sub="Set status, mark proof and visits, run AI proof" />
          <Row href="/admin/users" title="Users" sub="Find, suspend or reactivate accounts" />
        </section>
      </div>
    </AdminFrame>
  )
}

export default function AdminPage() {
  return (
    <RequireAuth role="admin">
      <AdminContent />
    </RequireAuth>
  )
}
