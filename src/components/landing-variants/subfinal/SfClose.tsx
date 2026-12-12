'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { SCHOOLS } from '@/lib/schools'
import ListPropertyLink from '../shared/ListPropertyLink'

export default function SfClose() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-[1600px] px-4 py-24 sm:px-6 lg:px-10 lg:py-36">
        <h2 className="font-display text-[clamp(3rem,10vw,10rem)] font-semibold leading-[0.85] tracking-[-0.06em] text-ink">
          Moving soon?
          <br />
          Start with <span className="font-editorial font-normal italic text-[var(--mo-signal)]">your</span> school.
        </h2>
        <ul className="mt-10 flex flex-wrap gap-2">
          {Object.entries(SCHOOLS).map(([slug, s]) => (
            <li key={slug}>
              <Link href={`/schools/${slug}`} className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-3 font-semibold text-ink transition-colors hover:border-[var(--mo-signal)] hover:bg-[var(--mo-signal)] hover:text-[var(--mo-on-signal)]">
                {s.code} <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted">
          <Link href="/listings" className="hover:text-ink">[All rooms]</Link>
          <ListPropertyLink className="hover:text-ink">[List a property]</ListPropertyLink>
        </div>
      </div>
    </section>
  )
}
