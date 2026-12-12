'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Box, Camera, Map as MapIcon, Search, LayoutPanelTop } from 'lucide-react'
import FloorPlan from '@/components/landing/FloorPlan'
import { PHOTOS } from '@/components/landing/content'
import DragPan from '../shared/DragPan'
import TourLauncher from '../shared/TourLauncher'
import ListPropertyLink from '../shared/ListPropertyLink'
import { useSearchSubmit } from '../shared/useSearchSubmit'
import VfMap from './VfMap'

const MODES = [
  { id: 'photos', label: 'Photos', icon: Camera },
  { id: 'tour', label: '360° tour', icon: Box },
  { id: 'plan', label: 'Floor plan', icon: LayoutPanelTop },
  { id: 'map', label: 'Map', icon: MapIcon },
] as const
type Mode = (typeof MODES)[number]['id']

const SHOTS = [PHOTOS.bedroom, PHOTOS.livingRoom, PHOTOS.twinRoom, PHOTOS.sharedRoom]

export default function VfHero() {
  const [mode, setMode] = useState<Mode>('photos')
  const [shot, setShot] = useState(0)
  const [query, setQuery] = useState('')
  const submit = useSearchSubmit()
  const reduce = useReducedMotion()

  return (
    <section aria-label="Find a room" className="relative h-[100svh] min-h-[640px] w-full overflow-hidden bg-paper">
      {/* Stage */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={mode === 'photos' ? `photos-${shot}` : mode}
          className="absolute inset-0"
          initial={reduce ? false : { opacity: 0, scale: 1.03 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduce ? undefined : { opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          {mode === 'photos' && <Image src={SHOTS[shot]} alt="Sample self-contain room in Akoka" fill priority sizes="100vw" className="object-cover" />}
          {mode === 'tour' && <DragPan src={PHOTOS.livingRoom} alt="Drag to look around the sample room" className="absolute inset-0" />}
          {mode === 'plan' && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#e9e6dd] text-[#141412]">
              <FloorPlan className="h-[70%] w-auto max-w-[92%] md:translate-x-[12%] md:translate-y-[-6%]" />
            </div>
          )}
          {mode === 'map' && <VfMap className="absolute inset-0 h-full w-full" />}
        </motion.div>
      </AnimatePresence>

      {/* Legibility shade */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/10" />

      {/* Mode switcher, top-right on desktop */}
      <div className="absolute inset-x-0 top-20 z-10 px-5 lg:inset-x-auto lg:right-10 lg:top-24 lg:px-0">
        <div role="tablist" aria-label="View the sample room" className="no-scrollbar flex gap-1 overflow-x-auto rounded-full bg-black/55 p-1 text-[#fff] lg:w-auto">
          {MODES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              role="tab"
              aria-selected={mode === id}
              onClick={() => setMode(id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-campus ${
                mode === id ? 'bg-white text-black' : 'text-white/80 hover:text-[#fff]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        {mode === 'tour' && (
          <div className="mt-3 flex items-center gap-3 text-xs text-white/80 lg:justify-end">
            <span>Drag to look around</span>
            <TourLauncher className="rounded-full border border-white/40 px-3 py-1.5 font-medium text-[#fff] hover:bg-white hover:text-black">
              Open full 360°
            </TourLauncher>
          </div>
        )}
      </div>

      {/* Copy and search */}
      <div className="absolute inset-x-0 bottom-0 z-10 mx-auto max-w-[1600px] px-5 pb-8 text-[#fff] lg:px-10 lg:pb-12">
        <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div className="max-w-2xl">
            <h1 className="text-[44px] font-semibold leading-[0.98] tracking-[-0.035em] sm:text-6xl lg:text-[88px]">
              Find your space before you arrive.
            </h1>
            <p className="mt-4 max-w-md text-base text-white/75 sm:text-lg">Walk through real rooms near your school, see every fee, then book a viewing.</p>
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault()
                submit(query)
              }}
              className="mt-6 flex w-full max-w-xl items-center gap-2 rounded-full bg-white p-1.5 pl-5 text-black shadow-2xl focus-within:ring-2 focus-within:ring-campus"
            >
              <Search className="h-4 w-4 shrink-0 text-black/50" aria-hidden="true" />
              <label className="min-w-0 flex-1">
                <span className="sr-only">School, area or gate</span>
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="UNILAG, Akoka, Yaba…" className="w-full min-w-0 bg-transparent py-2 text-base outline-none placeholder:text-black/45" />
              </label>
              <button type="submit" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#000] px-5 py-3 text-sm font-medium text-[#fff] hover:bg-black/85">
                Search <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
              <Link href="/listings" className="underline-offset-4 hover:text-[#fff] hover:underline">Browse all rooms</Link>
              <ListPropertyLink className="underline-offset-4 hover:text-[#fff] hover:underline">List student housing</ListPropertyLink>
            </div>
          </div>

          {/* Listing chip, like the sticky info on a listing page */}
          <div className="hidden w-[340px] rounded-2xl bg-black/60 p-5 text-[#fff] lg:block">
            <p className="font-label text-[11px] uppercase tracking-[0.12em] text-white/60">Sample · Self-contain · Akoka</p>
            <p className="mt-2 text-3xl font-semibold tracking-tight">₦460,000</p>
            <p className="text-sm text-white/70">Total to move in, every fee included</p>
            <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-white/15 pt-4 text-sm">
              <div><dt className="text-white/55">Walk</dt><dd>6 min</dd></div>
              <div><dt className="text-white/55">Gate</dt><dd>Gate 2</dd></div>
              <div><dt className="text-white/55">Size</dt><dd>15 m²</dd></div>
            </dl>
            {mode === 'photos' && (
              <div className="mt-4 flex gap-2">
                {SHOTS.map((src, i) => (
                  <button key={src} onClick={() => setShot(i)} aria-label={`Photo ${i + 1}`} className={`relative h-12 flex-1 overflow-hidden rounded-md ring-2 ${shot === i ? 'ring-white' : 'ring-transparent opacity-60 hover:opacity-100'}`}>
                    <Image src={src} alt="" fill sizes="80px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
