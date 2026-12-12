'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { SCHOOLS } from '@/lib/schools'
import ListPropertyLink from '../shared/ListPropertyLink'
import { useSearchSubmit } from '../shared/useSearchSubmit'
import WfMap from './WfMap'

export default function WfHero() {
  const [query, setQuery] = useState('')
  const submit = useSearchSubmit()
  return (
    <section aria-label="Find a room" className="border-b-2 border-ink">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14 lg:px-10 lg:py-16">
        <div className="flex flex-col justify-center">
          <h1 className="text-[56px] font-extrabold uppercase leading-[0.86] tracking-[-0.01em] [font-stretch:72%] sm:text-[88px] lg:text-[112px]">
            Find your space <span className="bg-keke px-2 text-[#111211] [box-decoration-break:clone]">before</span> you arrive.
          </h1>
          <p className="mt-6 max-w-md text-lg">Real rooms near your school, the walk to the gate, and every fee. Then book a viewing.</p>

          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              submit(query)
            }}
            className="mt-8 border-2 border-ink bg-paper"
          >
            <label className="flex items-stretch">
              <span className="flex w-20 shrink-0 items-center justify-center border-r-2 border-ink bg-ink font-label text-xs font-semibold uppercase tracking-wider text-paper">To</span>
              <span className="sr-only">School, area or gate</span>
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="School, area or gate" className="min-w-0 flex-1 bg-transparent px-4 py-4 text-lg font-semibold outline-none placeholder:font-normal placeholder:text-ink-muted" />
              <button type="submit" className="inline-flex shrink-0 items-center gap-2 bg-keke px-5 font-bold text-[#111211] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-campus">
                <span className="hidden sm:inline">Search</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
                <span className="sr-only sm:hidden">Search</span>
              </button>
            </label>
          </form>
          <div className="mt-4 flex flex-wrap gap-2">
            {Object.values(SCHOOLS).map((s) => (
              <button key={s.code} type="button" onClick={() => submit(s.code)} className="border-2 border-ink px-3 py-1 font-label text-xs font-semibold hover:bg-ink hover:text-paper">
                {s.code}
              </button>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
            <Link href="/listings" className="underline decoration-2 underline-offset-4 hover:text-campus">Find rooms near school</Link>
            <ListPropertyLink className="underline decoration-2 underline-offset-4 hover:text-campus">List student housing</ListPropertyLink>
          </div>
        </div>
        <WfMap />
      </div>
    </section>
  )
}
