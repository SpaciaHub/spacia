'use client'

import { useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { ArrowUpRight, Search } from 'lucide-react'
import RequireAuth from '@/components/auth/RequireAuth'
import DashboardShell from '@/components/dashboard/DashboardShell'
import { useAuth } from '@/context/AuthContext'
import { matchSchools, schoolUrl, useDirectory } from '@/lib/directory'
import { request } from '@/lib/api'

function Demand() {
  const { user } = useAuth()
  const directory = useDirectory()
  const { data, error, mutate } = useSWR(['school-demand', user?.id],
    () => request<{ code: string; students: number }[]>('/alerts/demand'), { refreshInterval: 60000 })
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [limit, setLimit] = useState(25)
  const counts = new Map(data?.map(row => [row.code, row.students]))
  const total = data?.reduce((sum, entry) => sum + entry.students, 0)
  const unmet = directory.schools.filter(s => counts.has(s.code) && !s.count).length
  const rows = matchSchools(directory.schools, query)
    .filter(s => filter === 'all' || (counts.has(s.code) && (filter === 'interest' || s.count === 0)))
  if (!query.trim()) rows.sort((a, b) => (counts.get(b.code) ?? 0) - (counts.get(a.code) ?? 0) || a.count - b.count || a.code.localeCompare(b.code))
  return (
    <DashboardShell title="Student demand" description="Students who registered interest and live listings by school."
      actions={<Link href="/dashboard/listings/new" className="db-btn">New listing</Link>}>
      {error || directory.error ? (
        <button className="db-btn-ghost" onClick={() => { void mutate(); void directory.mutate() }}>Retry loading demand</button>
      ) : !data || directory.isLoading ? <p role="status">Loading schools...</p> : (
        <>
          <dl className="grid grid-cols-3 gap-3 border-b border-line pb-6">
            {[['Registrations', total], ['Schools with interest', data.length], ['Still without listings', unmet]].map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse justify-end gap-2">
                <dt className="text-sm text-ink-muted">{label}</dt>
                <dd className="text-3xl font-semibold tabular-nums sm:text-4xl">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="my-6 flex flex-wrap items-center justify-between gap-4">
            <label className="flex min-w-0 grow items-center gap-2 border-b border-line py-3 sm:max-w-md">
              <Search className="size-4 shrink-0" />
              <input type="search" aria-label="Find a school" value={query} placeholder="School, town or area"
                className="min-w-0 grow bg-transparent" onChange={e => { setQuery(e.target.value); setLimit(25) }} />
            </label>
            <select className="border-b border-line bg-paper py-3" aria-label="Demand filter" value={filter}
              onChange={e => { setFilter(e.target.value); setLimit(25) }}>
              <option value="all">All schools</option>
              <option value="interest">With student interest</option>
              <option value="unmet">Interest but no listings</option>
            </select>
          </div>
          <table className="w-full table-fixed text-left text-sm">
            <thead className="text-xs text-ink-muted">
              <tr className="border-b border-line">
                <th className="py-3 font-medium">School</th>
                <th className="w-16 text-center font-medium sm:w-32">Students</th>
                <th className="w-16 text-center font-medium sm:w-32">Listings</th>
                <th className="w-11 text-right font-medium sm:w-36">List</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, limit).map(s => (
                <tr key={s.code} className="border-b border-line hover:bg-paper-2">
                  <th scope="row" className="break-words py-4 pr-2 font-medium">
                    <Link href={schoolUrl(s.code)} prefetch={false} className="hover:underline">{s.code}</Link>
                    <span className="mt-1 block text-xs font-normal text-ink-muted">{s.name}</span>
                  </th>
                  <td className="text-center text-base font-semibold tabular-nums">{counts.get(s.code) ?? 0}</td>
                  <td className="text-center tabular-nums">{s.count}</td>
                  <td className="text-right">
                    <Link href={'/dashboard/listings/new?school=' + encodeURIComponent(s.code)} prefetch={false}
                      aria-label={'List near ' + s.code} title={'List near ' + s.code}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 font-medium hover:underline">
                      <span className="hidden sm:inline">{s.count ? 'List here' : 'List first'}</span><ArrowUpRight className="size-5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <p className="py-8">No schools match this filter.</p>}
          {limit < rows.length && <button className="db-btn-ghost mt-6" onClick={() => setLimit(limit + 25)}>Show more schools</button>}
        </>
      )}
    </DashboardShell>
  )
}

export default function DemandPage() {
  return <RequireAuth role="landlord"><Demand /></RequireAuth>
}
