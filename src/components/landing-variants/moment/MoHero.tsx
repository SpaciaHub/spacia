'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, Search } from 'lucide-react'
import { PHOTOS } from '@/components/landing/content'
import { useSearchSubmit } from '../shared/useSearchSubmit'
import MoHelix from './MoHelix'

const ease = [0.22, 1, 0.36, 1] as const

export function MoHero() {
  const [query, setQuery] = useState('')
  const submit = useSearchSubmit()
  const reduce = useReducedMotion()
  const rise = (d: number) => (reduce ? {} : { initial: { opacity: 0, y: 40 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.9, delay: 1.25 + d, ease } })

  return (
    <section id="rooms" aria-label="Find a room" className="relative h-[100svh] min-h-[640px] overflow-hidden">
      <MoHelix className="absolute inset-0" />
      {/* Keep the type readable over the photos */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,var(--sp-paper)_100%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-paper to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-paper via-paper/85 to-transparent" />

      <div className="pointer-events-none absolute inset-x-0 top-20 mx-auto flex max-w-[1600px] justify-between px-4 font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted sm:px-6 lg:top-24 lg:px-10">
        <span><span className="text-[var(--mo-signal)]">[01]</span> Rooms near your school</span>
        <span className="hidden sm:block">Sample rooms · Lagos</span>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto max-w-[1600px] px-4 pb-8 sm:px-6 lg:px-10 lg:pb-12">
        <h1 className="font-display text-[clamp(3.1rem,10.5vw,10.5rem)] font-semibold leading-[0.86] tracking-[-0.055em] text-ink">
          <motion.span {...rise(0)} className="block">Find your space</motion.span>
          <motion.span {...rise(0.08)} className="block">
            <span className="font-editorial font-normal italic tracking-[-0.03em] text-[var(--mo-signal)]">before</span> you arrive.
          </motion.span>
        </h1>
        <motion.div {...rise(0.16)} className="mt-6 flex flex-col gap-5 lg:mt-8 lg:flex-row lg:items-end lg:justify-between">
          <p className="max-w-md text-base leading-7 text-ink-muted sm:text-lg">See inside real rooms near your school, know the full cost, then book a viewing.</p>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              submit(query)
            }}
            className="pointer-events-auto flex w-full max-w-xl items-center gap-2 rounded-full border border-line bg-paper/80 p-1.5 pl-5 backdrop-blur-md focus-within:border-[var(--mo-signal)]"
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
        </motion.div>
        <motion.p {...rise(0.24)} className="mt-6 font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted">
          [Drag to explore <span className="text-[var(--mo-signal)]">·</span> Scroll to continue]
        </motion.p>
      </div>
    </section>
  )
}

const FACTS = ['Exact rent', 'Every fee listed', '360° room tours', 'Verified agents', 'Availability confirmed', 'Viewings tracked', 'Distance to your gate']

export function MoTicker() {
  const row = [...FACTS, ...FACTS]
  return (
    <div className="overflow-hidden bg-[var(--mo-signal)] py-3 text-[var(--mo-on-signal)]" aria-label={FACTS.join(', ')}>
      <div className="mo-marquee flex w-max" aria-hidden="true">
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0">
            {row.map((f, i) => (
              <span key={`${k}-${i}`} className="flex items-center gap-6 pr-6 font-display text-lg font-semibold uppercase tracking-[-0.01em] sm:text-xl">
                {f} <span className="text-sm">✱</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

const LINES = ['The door opens.', 'The room is the one you saw.', 'The price is the one you were told.']

// Pinned section: a small room photo grows to fill the screen while three lines land in turn.
export function MoMoment() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const clip = useTransform(scrollYProgress, [0, 0.55], ['inset(30% 34% 30% 34% round 8px)', 'inset(0% 0% 0% 0% round 0px)'])
  const scale = useTransform(scrollYProgress, [0, 0.6], [1.25, 1])
  const headOpacity = useTransform(scrollYProgress, [0, 0.25], [1, 0])
  const o0 = useTransform(scrollYProgress, [0.35, 0.45], [0, 1])
  const o1 = useTransform(scrollYProgress, [0.5, 0.6], [0, 1])
  const o2 = useTransform(scrollYProgress, [0.65, 0.75], [0, 1])
  const ops = [o0, o1, o2]

  return (
    <section ref={ref} aria-label="Built for that moment" className="relative h-[300vh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div style={{ clipPath: clip }} className="absolute inset-0">
          <motion.div style={{ scale }} className="absolute inset-0">
            <Image src={PHOTOS.bedroom} alt="Sample self-contain in Akoka" fill sizes="100vw" className="object-cover" />
          </motion.div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/30" />
        </motion.div>

        <motion.div style={{ opacity: headOpacity }} className="pointer-events-none absolute inset-x-0 top-[9%] px-4 text-center">
          <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted">[The moment]</p>
          <h2 className="mx-auto mt-4 max-w-5xl font-display text-[clamp(2.4rem,6.5vw,6.5rem)] font-semibold leading-[0.9] tracking-[-0.05em] text-ink">
            We built Spacia <span className="font-editorial font-normal italic text-[var(--mo-signal)]">for</span> that moment.
          </h2>
        </motion.div>

        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[1600px] px-4 pb-10 sm:px-6 lg:px-10 lg:pb-14">
          {LINES.map((l, i) => (
            <motion.p key={l} style={{ opacity: ops[i] }} className="font-display text-[clamp(1.9rem,5vw,4.5rem)] font-semibold leading-[1] tracking-[-0.045em] text-[#f1efe8]">
              <span className="mr-3 align-top font-label text-xs font-normal tracking-[0.12em] text-[#ff5a2c]">[{String(i + 1).padStart(2, '0')}]</span>
              {l}
            </motion.p>
          ))}
        </div>
      </div>
    </section>
  )
}
