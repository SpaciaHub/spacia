'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Search } from 'lucide-react'
import RooflinePage from '@/components/roofline/RooflinePage'
import { SchoolRequest } from '@/components/SchoolPicker'
import { matchSchools, roomCount, schoolUrl, useDirectory } from '@/lib/directory'

export default function SchoolsPage() {
  const { schools, error, isLoading, mutate } = useDirectory()
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('')
  const [available, setAvailable] = useState(false)
  const [limit, setLimit] = useState(30)
  const entries = matchSchools(schools, query).filter(s => (!kind || s.kind === kind) && (!available || s.count > 0))

  return (
    <RooflinePage wide eyebrow="School guides" title="Start with your school.">
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex min-w-0 grow items-center gap-3 border-b border-line py-3 sm:basis-72">
          <Search className="size-5 shrink-0" />
          <input className="w-full min-w-0 bg-transparent outline-none" aria-label="Search schools" type="search"
            placeholder="School, town, campus or area" value={query} onChange={e => { setQuery(e.target.value); setLimit(30) }} />
        </label>
        <select aria-label="School type" className="border-b border-line bg-paper py-3"
          value={kind} onChange={e => { setKind(e.target.value); setLimit(30) }}>
          <option value="">All types</option>
          <option value="University">Universities</option>
          <option value="Polytechnic">Polytechnics</option>
          <option value="College">Colleges</option>
          <option value="Other">Other</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={available} onChange={e => { setAvailable(e.target.checked); setLimit(30) }} /> With listings
        </label>
      </div>
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-x-4">
        {error ? <button onClick={() => mutate()}>Retry loading schools</button> :
          <p role="status" className="rp-label">{isLoading ? 'Loading schools...' : entries.length + (entries.length === 1 ? ' school' : ' schools')}</p>}
        <SchoolRequest initial={query} />
      </div>
      {!isLoading && !error && !entries.length && <p>No schools match these filters.</p>}
      <ul className="rp-schools">
        {entries.slice(0, limit).map((school, index) => (
          <li key={school.code}>
            <Link href={schoolUrl(school.code)} prefetch={false} className="rp-school">
              <span className="rp-label">{String(index + 1).padStart(2, '0')}</span>
              <span className="min-w-0">
                <span className="rp-school-code block break-all" style={school.code.length > 7 ? { fontSize: '1.15rem' } : undefined}>{school.code}</span>
                <span className="rp-school-areas block lg:hidden">{school.name} · {roomCount(school)}</span>
              </span>
              <span className="hidden min-w-0 lg:block">
                <span className="rp-school-name block">{school.name}</span>
                <span className="rp-school-areas block">{[school.city, ...school.areas].filter(Boolean).join(' · ') || school.kind}</span>
              </span>
              <span className="rp-school-rent hidden lg:block">{roomCount(school)}</span>
              <ArrowUpRight className="rp-school-arrow h-5 w-5" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      {entries.length > limit && <button className="db-btn mt-6" onClick={() => setLimit(limit + 30)}>Show more schools</button>}
    </RooflinePage>
  )
}
