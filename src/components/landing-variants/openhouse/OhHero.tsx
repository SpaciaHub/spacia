'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, BadgeCheck, Box, CalendarCheck, Footprints, MapPin, Search } from 'lucide-react'
import { PHOTOS } from '@/components/landing/content'
import { SCHOOLS } from '@/lib/schools'
import ListPropertyLink from '../shared/ListPropertyLink'
import { useSearchSubmit } from '../shared/useSearchSubmit'

function Note({ children, className }: { children: React.ReactNode; className: string }) {
  return <span className={`absolute z-20 items-center gap-2 whitespace-nowrap rounded-full bg-[var(--oh-card)] px-3.5 py-2 text-[13px] font-semibold text-ink shadow-[0_10px_30px_-12px_rgb(0_0_0/0.35)] ${className}`}>{children}</span>
}

export default function OhHero() {
  const [query, setQuery] = useState('')
  const submit = useSearchSubmit()
  const reduce = useReducedMotion()
  const rise = (d: number) => (reduce ? {} : { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: d, ease: [0.22, 1, 0.36, 1] as const } })

  return (
    <section aria-label="Find a room" className="overflow-hidden">
      <div className="mx-auto max-w-[1320px] px-5 pt-10 text-center lg:px-8 lg:pt-16">
        <motion.h1 {...rise(0)} className="mx-auto max-w-4xl font-editorial text-[46px] font-semibold leading-[0.98] tracking-[-0.035em] sm:text-7xl lg:text-[96px]">
          Find your space <span className="text-[var(--oh-clay)]">before</span> you arrive.
        </motion.h1>
        <motion.p {...rise(0.08)} className="mx-auto mt-5 max-w-xl text-lg text-ink-muted sm:text-xl">See inside real rooms near your school, know the full cost, then book a viewing.</motion.p>

        <motion.form
          {...rise(0.16)}
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            submit(query)
          }}
          className="mx-auto mt-8 flex max-w-2xl items-center gap-2 rounded-full bg-[var(--oh-card)] p-2 pl-6 text-left shadow-[0_20px_50px_-20px_rgb(0_0_0/0.35)] ring-1 ring-line focus-within:ring-2 focus-within:ring-campus"
        >
          <Search className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
          <label className="min-w-0 flex-1">
            <span className="sr-only">School, area or gate</span>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a school, area or gate" className="w-full min-w-0 bg-transparent py-2.5 text-lg outline-none placeholder:text-ink-muted" />
          </label>
          <button type="submit" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-campus-fill px-4 py-3.5 font-semibold text-on-campus hover:opacity-90 sm:px-6">
            <span className="hidden sm:inline">Find rooms</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
            <span className="sr-only sm:hidden">Search</span>
          </button>
        </motion.form>
        <motion.div {...rise(0.22)} className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {Object.values(SCHOOLS).map((s) => (
            <button key={s.code} type="button" onClick={() => submit(s.code)} className="rounded-full bg-paper-2 px-4 py-1.5 text-sm font-semibold text-ink hover:bg-ink hover:text-paper">
              {s.code}
            </button>
          ))}
          <Link href="/listings" className="ml-2 text-sm font-medium text-ink-muted underline underline-offset-4 hover:text-ink">All rooms</Link>
          <ListPropertyLink className=" text-sm font-medium text-ink-muted underline underline-offset-4 hover:text-ink">I&rsquo;m an agent</ListPropertyLink>
        </motion.div>
      </div>

      {/* Collage: a listing as students see it, between two real rooms */}
      <div className="relative mx-auto mt-14 h-[600px] max-w-[1200px] px-5 sm:h-[600px] lg:mt-16 lg:h-[640px]">
        <motion.div {...rise(0.3)} className="absolute left-[2%] top-16 hidden h-[360px] w-[30%] -rotate-3 overflow-hidden rounded-[28px] md:block">
          <Image src={PHOTOS.twinRoom} alt="Sample shared room" fill sizes="30vw" className="object-cover" />
        </motion.div>
        <motion.div {...rise(0.36)} className="absolute right-[2%] top-24 hidden h-[340px] w-[30%] rotate-3 overflow-hidden rounded-[28px] md:block">
          <Image src={PHOTOS.livingRoom} alt="Sample mini flat" fill sizes="30vw" className="object-cover" />
        </motion.div>
        <Note className="left-[6%] top-8 hidden md:inline-flex"><Footprints className="h-4 w-4 text-campus" aria-hidden="true" /> 6 min to Gate 2</Note>
        <Note className="bottom-40 left-[10%] hidden md:inline-flex"><BadgeCheck className="h-4 w-4 text-campus" aria-hidden="true" /> Water source checked</Note>
        <Note className="right-[8%] top-10 hidden md:inline-flex"><Box className="h-4 w-4 text-[var(--oh-clay)]" aria-hidden="true" /> 360° tour inside</Note>
        <Note className="bottom-32 right-[6%] hidden md:inline-flex"><CalendarCheck className="h-4 w-4 text-campus" aria-hidden="true" /> Viewing Sat, 10:00</Note>

        {/* Phone */}
        <motion.div {...rise(0.24)} className="absolute left-1/2 top-0 z-10 w-[300px] -translate-x-1/2 rounded-[44px] bg-[#111] p-2.5 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.55)] sm:w-[320px]">
          <div className="overflow-hidden rounded-[36px] bg-[#fbf7f1] text-left text-[#1f1b16]">
            <div className="relative h-[250px]">
              <Image src={PHOTOS.bedroom} alt="Sample self-contain in Akoka, as shown on Spacia" fill priority sizes="320px" className="object-cover" />
              <span className="absolute left-3 top-3 rounded-full bg-[#fff] px-2.5 py-1 text-[11px] font-semibold">1 / 14</span>
              <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#1f1b16] px-2.5 py-1 text-[11px] font-semibold text-[#fff]"><Box className="h-3 w-3" aria-hidden="true" /> 360°</span>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1e5a3e]"><BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> Verified agent</div>
              <p className="mt-1 text-[19px] font-bold leading-tight">Self-contain, Akoka</p>
              <p className="mt-1 flex items-center gap-1 text-[12px] text-[#6b6257]"><MapPin className="h-3 w-3" aria-hidden="true" /> 6 min walk to UNILAG Gate 2</p>
              <div className="mt-3 flex items-end justify-between rounded-2xl bg-[#f2eadf] px-3 py-2.5">
                <div>
                  <p className="text-[11px] text-[#6b6257]">Total to move in</p>
                  <p className="text-[18px] font-bold">₦460,000</p>
                </div>
                <p className="text-[11px] font-semibold text-[#c9603b]">Agency fee ₦0</p>
              </div>
              <div className="mt-3 rounded-full bg-[#1e5a3e] py-3 text-center text-[14px] font-semibold text-[#fff]">Schedule viewing</div>
            </div>
          </div>
        </motion.div>
        <p className="absolute bottom-2 left-1/2 -translate-x-1/2 font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted">Sample listing</p>
      </div>
    </section>
  )
}
