'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { roomCount, schoolUrl, useDirectory } from '@/lib/directory'
import RevealLines, { Em } from '@/components/landing/RevealLines'
import { PHOTOS } from '@/components/landing/content'

const SCHOOL_PHOTOS: Record<string, string> = {
  unilag: PHOTOS.bedroom,
  ui: PHOTOS.compound,
  abu: PHOTOS.sharedRoom,
  oau: PHOTOS.twinRoom,
  unn: PHOTOS.livingRoom,
}


// The main landing's school index, with this page's orange signal in place of green.
export default function SfSchools({ tag = '[05]', as = 'h2' }: { tag?: string; as?: 'h1' | 'h2' } = {}) {
  const { featured } = useDirectory()
  const [active, setActive] = useState<string | null>(null)

  return (
    <section id="schools" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto max-w-[1440px] px-4 py-20 sm:px-6 lg:px-10 lg:py-28">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-x-10">
          <div className="lg:col-span-5">
            <p className="font-label text-[11px] uppercase tracking-[0.08em] text-ink-muted"><span className="text-[var(--mo-signal)]">{tag}</span> School guides</p>
            <RevealLines
              as={as}
              immediate={as === 'h1'}
              className="mt-4 font-display text-[clamp(2.5rem,4.6vw,4.75rem)] font-medium leading-[0.95] tracking-[-0.04em] text-ink"
              lines={[<span key="em">Start with <Em>your</Em></span>, 'school.']}
            />
          </div>
          <p className="max-w-md self-end text-base leading-7 text-ink-muted lg:col-span-4 lg:col-start-9">
            <Link href="/schools" className="inline-flex items-center gap-2 underline underline-offset-4">Browse all schools <ArrowUpRight className="size-4" /></Link>
          </p>
        </div>

        <ul className="relative mt-12 border-t border-ink" onMouseLeave={() => setActive(null)}>
          {featured.map((school, index) => {
            const slug = school.code.toLowerCase()
            const isActive = active === slug
            return (
              <li key={slug} className="relative border-b border-line">
                <Link
                  href={schoolUrl(school.code)}
                  onMouseEnter={() => setActive(slug)}
                  onFocus={() => setActive(slug)}
                  onBlur={() => setActive(null)}
                  className="group grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-4 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mo-signal)] sm:grid-cols-[3rem_1fr_auto] lg:grid-cols-[4rem_1fr_minmax(0,22rem)_2rem] lg:py-5"
                >
                  <span className="font-label text-[11px] text-ink-muted">{String(index + 1).padStart(2, '0')}</span>
                  <span className="min-w-0">
                    <span
                      className={`block truncate ${school.code.length > 7 ? 'text-2xl sm:text-4xl' : 'text-4xl sm:text-6xl lg:text-7xl'} leading-[0.95] tracking-[-0.045em] transition-colors duration-300 ${
                        isActive ? 'font-editorial italic text-[var(--mo-signal)]' : 'font-display font-medium text-ink'
                      }`}
                    >
                      {school.code}
                    </span>
                    <span className="mt-1 block font-label text-[11px] uppercase tracking-[0.06em] text-ink-muted lg:hidden">
                      {school.name} · {roomCount(school)}
                    </span>
                  </span>
                  <span className="hidden text-right font-label text-[11px] uppercase leading-5 tracking-[0.06em] text-ink-muted lg:block">
                    <span className="block text-ink">{school.name}</span>
                    <span className="block">{school.areas.join(' · ')}</span>
                    <span className="block">{roomCount(school)}</span>
                  </span>
                  <ArrowUpRight className={`h-5 w-5 justify-self-end transition-colors ${isActive ? 'text-[var(--mo-signal)]' : 'text-ink-muted'}`} aria-hidden="true" />
                </Link>
                <AnimatePresence>
                  {isActive && SCHOOL_PHOTOS[slug] && (
                    <motion.div
                      key={slug}
                      initial={{ opacity: 0, clipPath: 'inset(100% 0 0 0)' }}
                      animate={{ opacity: 1, clipPath: 'inset(0% 0 0 0)' }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      className="photo-grain pointer-events-none absolute left-[46%] top-1/2 z-10 hidden aspect-[4/3] w-64 -translate-y-1/2 overflow-hidden lg:block"
                      aria-hidden="true"
                    >
                      <Image src={SCHOOL_PHOTOS[slug]} alt="" fill sizes="256px" className="object-cover" />
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
