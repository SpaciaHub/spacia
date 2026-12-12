'use client'

import { use, useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { api } from '@/lib/api'
import type { ListingData } from '@/components/listings/ListingCard'
import SfListingCard, { SfCardSkeleton } from '@/components/listings/sf/SfListingCard'
import RevealLines, { Em } from '@/components/landing/RevealLines'
import { PHOTOS } from '@/components/landing/content'
import { SCHOOLS, SchoolSlug } from '@/lib/schools'

const SCHOOL_PHOTOS: Record<SchoolSlug, string> = {
  unilag: PHOTOS.bedroom,
  ui: PHOTOS.compound,
  abu: PHOTOS.sharedRoom,
  oau: PHOTOS.twinRoom,
  unn: PHOTOS.livingRoom,
}

export default function SchoolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const school = SCHOOLS[slug as SchoolSlug]
  const [listings, setListings] = useState<ListingData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!school) return
    api.listings.getAll({ university: school.code, limit: '6' })
      .then((data) => setListings((data as { listings: ListingData[] }).listings))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [school])

  if (!school) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-[1600px] flex-col justify-center px-4 sm:px-6 lg:px-10">
        <p className="-rotate-2 font-hand text-3xl text-[var(--mo-signal)]">not on the map yet…</p>
        <h1 className="mt-3 text-[clamp(2.5rem,6vw,5rem)] font-semibold leading-[0.95] tracking-[-0.05em]">School guide not found.</h1>
        <Link href="/schools" className="mt-8 w-fit rounded-full bg-[var(--mo-signal)] px-5 py-2.5 text-sm font-semibold text-[var(--mo-on-signal)]">Browse schools</Link>
      </div>
    )
  }

  const facts = [
    { label: 'Where students live', value: school.areas.join(' · ') },
    { label: 'Campus gates', value: school.gates.join(' · ') },
    { label: 'Typical rent', value: school.averageRent },
  ]

  return (
    <div>
      <section className="mx-auto max-w-[1600px] px-4 pb-14 pt-6 sm:px-6 lg:px-10 lg:pb-20">
        <Link href="/schools" className="inline-flex items-center gap-2 py-3 font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All schools
        </Link>
        <div className="mt-6 grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-x-10">
          <div className="lg:col-span-7">
            <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted">
              <span className="text-[var(--mo-signal)]">[{school.code}]</span> Student housing guide · {school.city}
            </p>
            <RevealLines
              as="h1"
              immediate
              className="mt-4 font-display text-[clamp(3rem,7.5vw,7.5rem)] font-semibold leading-[0.9] tracking-[-0.055em] text-ink"
              lines={[
                'Living near',
                <span key="em"><Em><span className="text-[var(--mo-signal)]">{school.code}</span></Em>.</span>,
              ]}
            />
            <p className="mt-6 max-w-lg text-lg leading-8 text-ink-muted">
              Rooms near the {school.name} with the real move-in cost, the nearest gate and who is behind each listing, before you book an inspection.
            </p>
          </div>
          <motion.div
            initial={{ opacity: 0, clipPath: 'inset(100% 0 0 0)' }}
            animate={{ opacity: 1, clipPath: 'inset(0% 0 0 0)' }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
            className="photo-grain relative aspect-[4/3] overflow-hidden rounded-[22px] lg:col-span-5"
          >
            <Image src={SCHOOL_PHOTOS[slug as SchoolSlug]} alt="" fill priority sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
          </motion.div>
        </div>

        <dl className="mt-12 grid border-y border-line md:grid-cols-3">
          {facts.map((f, i) => (
            <div key={f.label} className={`py-5 md:px-6 ${i > 0 ? 'border-t border-line md:border-l md:border-t-0' : 'md:pl-0'}`}>
              <dt className="font-label text-[10px] uppercase tracking-[0.14em] text-ink-muted">{f.label}</dt>
              <dd className="mt-2 text-xl font-semibold tracking-[-0.02em] text-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="near" className="border-t border-line">
        <div className="mx-auto max-w-[1600px] px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted"><span className="text-[var(--mo-signal)]">[01]</span> Rooms</p>
              <h2 id="near" className="mt-3 text-[clamp(2.2rem,4.5vw,4rem)] font-semibold leading-[0.95] tracking-[-0.05em] text-ink">
                Available <em className="font-editorial font-normal italic text-[var(--mo-signal)]">now</em>.
              </h2>
              <p className="mt-3 text-ink-muted">Browse without an account. Messaging and viewings need one.</p>
            </div>
            <Link href={`/listings?university=${school.code}`} className="inline-flex items-center gap-2 font-label text-[11px] uppercase tracking-[0.12em] text-ink hover:text-[var(--mo-signal)]">
              [All {school.code} rooms] <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => <SfCardSkeleton key={i} />)}
            </div>
          ) : listings.length > 0 ? (
            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.1 }}
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
              className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
            >
              {listings.map((listing, i) => <SfListingCard key={listing._id} listing={listing} index={i} />)}
            </motion.div>
          ) : (
            <div className="mt-10 border-t border-line pt-10">
              <p className="-rotate-2 font-hand text-3xl text-[var(--mo-signal)]">coming soon…</p>
              <p className="mt-3 text-2xl font-semibold tracking-[-0.03em]">No live {school.code} rooms yet.</p>
              <p className="mt-2 text-ink-muted">We are onboarding landlords around this campus.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
