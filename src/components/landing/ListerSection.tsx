'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import RevealLines, { Em } from './RevealLines'
import { useListPropertyAction } from './useListPropertyAction'

export default function ListerSection() {
  const listProperty = useListPropertyAction()

  return (
    <section className="border-t border-line bg-paper-2">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:gap-x-10 lg:px-10 lg:py-28">
        <div className="lg:col-span-7">
          <p className="font-label text-[11px] uppercase tracking-[0.08em] text-ink-muted">[06] For landlords and agents</p>
          <RevealLines
            className="mt-4 font-display text-[clamp(2.75rem,5.2vw,5.5rem)] font-medium leading-[0.95] tracking-[-0.04em] text-ink"
            lines={['Show students', <span key="em">the <Em>real</Em> place.</span>]}
          />
          <p className="mt-6 max-w-lg text-base leading-7 text-ink-muted">
            Publish clear photos, 360° views and the full move-in cost. Get enquiries from students who already know what they are viewing, and track every viewing request in one place.
          </p>
        </div>
        <div className="flex flex-col justify-end gap-3 lg:col-span-4 lg:col-start-9">
          <Link
            href={listProperty.href}
            onClick={listProperty.handleClick}
            className="flex items-center justify-between rounded-full bg-campus-fill px-6 py-4 text-base font-medium text-on-campus transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus"
          >
            Create lister account
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/listings"
            className="flex items-center justify-between rounded-full border border-ink px-6 py-4 text-base font-medium text-ink transition-colors hover:bg-ink hover:text-paper"
          >
            See the student view
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
