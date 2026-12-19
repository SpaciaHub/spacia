'use client'

import dynamic from 'next/dynamic'
import { useRef, useState } from 'react'
import { preload } from 'react-dom'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, Search } from 'lucide-react'
import Link from 'next/link'
import { matchSchools, useDirectory } from '@/lib/directory'
import { HELIX_PHOTO_URLS } from './helixPhotos'
import { useSearchSubmit } from '../shared/useSearchSubmit'

const ease = [0.22, 1, 0.36, 1] as const

// Three.js loads in its own chunk, so the headline and search are ready before the 3D code arrives.
const SfHelix = dynamic(() => import('./SfHelix'), { ssr: false })

// Letters rise into place one after another, each inside its own mask.
function Rise({ text, from = 0 }: { text: string; from?: number }) {
  return (
    <span aria-hidden="true">
      {text.split(' ').map((word, w, all) => {
        const offset = from + all.slice(0, w).join(' ').length + (w ? 1 : 0)
        return (
          <span key={w} className="sf-rise-mask">
            {Array.from(word).map((c, i) => (
              <span key={i} className="sf-rise" style={{ ['--i' as string]: offset + i }}>{c}</span>
            ))}
            {w < all.length - 1 && '\u00a0'}
          </span>
        )
      })}
    </span>
  )
}

// Moment's room spiral. On scroll the two headline lines split apart and the spiral lifts away.
export default function SfHero() {
  const ref = useRef<HTMLElement>(null)
  const [query, setQuery] = useState('')
  const submit = useSearchSubmit()
  const { schools, featured } = useDirectory()
  const suggestions = query.trim() ? matchSchools(schools, query).slice(0, 4) : featured
  const reduce = useReducedMotion()
  // Start fetching the spiral photos with the page, not after the 3D code has loaded.
  HELIX_PHOTO_URLS.forEach((href) => preload(href, { as: 'image', fetchPriority: 'high' }))
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const leftX = useTransform(scrollYProgress, [0, 1], ['0%', reduce ? '0%' : '-28%'])
  const rightX = useTransform(scrollYProgress, [0, 1], ['0%', reduce ? '0%' : '22%'])
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, reduce ? 1 : 0])
  const rise = (d: number) => (reduce ? {} : { initial: { opacity: 0, y: 40 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay: 0.1 + d, ease } })

  return (
    <section ref={ref} id="rooms" aria-label="Find a room" className="relative h-[100svh] min-h-[640px] overflow-hidden">
      <div aria-hidden="true" className="sf-hero-light pointer-events-none absolute inset-0" />
      <SfHelix className="absolute inset-0" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,var(--sp-paper)_100%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-paper to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-paper via-paper/85 to-transparent" />

      <div className="pointer-events-none absolute inset-x-0 top-20 mx-auto flex max-w-[1600px] justify-between px-4 font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted sm:px-6 lg:top-24 lg:px-10">
        <span><span className="text-[var(--mo-signal)]">[01]</span> Rooms near your school</span>
        <span className="hidden sm:block">Sample rooms · Lagos</span>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto max-w-[1600px] px-4 pb-8 sm:px-6 lg:px-10 lg:pb-12">
        <h1 aria-label="Find your space before you arrive." className="font-display text-[clamp(3.1rem,10.5vw,10.5rem)] font-semibold leading-[0.86] tracking-[-0.055em] text-ink">
          <motion.span style={{ x: leftX }} className="block">
            <span className="block"><Rise text="Find your space" /></span>
          </motion.span>
          <motion.span style={{ x: rightX }} className="block">
            <span className="block">
              <span className="font-editorial font-normal italic tracking-[-0.03em] text-[var(--mo-signal)]"><Rise text="before" from={16} /></span> <Rise text="you arrive." from={23} />
            </span>
          </motion.span>
        </h1>
        <motion.div style={{ opacity: fade }}>
          <motion.div {...rise(0.16)} className="mt-6 flex flex-col gap-5 lg:mt-8 lg:flex-row lg:items-end lg:justify-between">
            <p className="max-w-md text-base leading-7 text-ink-muted sm:text-lg">See inside real rooms near your school, know the full cost, then book a viewing.</p>
            <div className="pointer-events-auto w-full max-w-xl">
              <form
                role="search"
                onSubmit={(e) => {
                  e.preventDefault()
                  submit(query)
                }}
                className="flex w-full items-center gap-2 rounded-full border border-line bg-paper/90 p-1.5 pl-5 focus-within:border-[var(--mo-signal)]"
              >
                <Search className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
                <label className="min-w-0 flex-1">
                  <span className="sr-only">School, area or gate</span>
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="UNILAG, Akoka, Gate 2…" className="w-full min-w-0 bg-transparent py-2.5 text-base text-ink outline-none placeholder:text-ink-muted" />
                </label>
                <button type="submit" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[var(--mo-signal)] px-4 py-3 text-sm font-semibold text-[var(--mo-on-signal)] hover:opacity-90 sm:px-6">
                  <span className="hidden sm:inline">Find rooms</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  <span className="sr-only sm:hidden">Search</span>
                </button>
              </form>
              <div className="mt-3 flex flex-wrap gap-1.5 pl-1">
                {suggestions.map((s) => (
                  <button key={s.code} title={s.name} type="button" onClick={() => submit(s.code)} className="rounded-full border border-line px-3 py-1 font-label text-[11px] uppercase tracking-[0.1em] text-ink-muted transition-colors hover:border-[var(--mo-signal)] hover:text-ink">
                    {query.trim() ? s.name : s.code}
                  </button>
                ))}
                <Link href="/schools" className="self-center px-2 text-xs font-medium underline underline-offset-4">All schools</Link>
              </div>
            </div>
          </motion.div>
          <motion.p {...rise(0.24)} className="mt-6 font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted">
            [Drag to explore <span className="text-[var(--mo-signal)]">·</span> Scroll to continue]
          </motion.p>
        </motion.div>
      </div>
    </section>
  )
}
