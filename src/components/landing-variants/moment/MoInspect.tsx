'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, BadgeCheck, Footprints } from 'lucide-react'
import DragPan from '../shared/DragPan'
import TourLauncher from '../shared/TourLauncher'
import { MO_ROOMS, naira } from './content'

const MODES = ['Photos', '360° tour', 'Night', 'Floor plan'] as const
type Mode = (typeof MODES)[number]

const NIGHT_CHECKS = ['Street light at the gate', 'Gate locked at 11pm', 'Security on site', 'Lit stairway']

function Plan() {
  return (
    <svg viewBox="0 0 400 280" className="h-full w-full text-ink" fill="none" stroke="currentColor" strokeLinecap="round" aria-label="Sample floor plan: room, bath, kitchenette">
      <g opacity="0.1" strokeWidth="1">
        {Array.from({ length: 11 }).map((_, i) => <line key={`v${i}`} x1={20 + i * 36} y1="10" x2={20 + i * 36} y2="270" />)}
        {Array.from({ length: 8 }).map((_, i) => <line key={`h${i}`} x1="10" y1={14 + i * 36} x2="390" y2={14 + i * 36} />)}
      </g>
      <path d="M50 40 H150 M220 40 H350 V240 H200 M150 240 H50 V40" strokeWidth="5" />
      <path d="M150 240 V200 M150 200 A40 40 0 0 1 190 240" strokeWidth="1.5" />
      <path d="M270 40 V110 M270 140 V150 H350" strokeWidth="3.5" />
      <path d="M70 60 H160 V160 H70 Z M70 82 H160" strokeWidth="1.5" />
      <path d="M280 175 H340 V205 H280 Z" strokeWidth="1.5" />
      <g fill="currentColor" stroke="none" fontFamily="var(--font-landing-mono), monospace" fontSize="10" letterSpacing="1" opacity="0.75">
        <text x="200" y="30" textAnchor="middle">4.2 M</text>
        <text x="115" y="190" textAnchor="middle">ROOM</text>
        <text x="310" y="95" textAnchor="middle">BATH</text>
        <text x="310" y="225" textAnchor="middle">KITCHEN</text>
      </g>
      <path d="M180 40 H190" stroke="var(--mo-signal)" strokeWidth="5" />
    </svg>
  )
}

// One sample room, shown big, with switchable views: photos, 360° tour, after dark, floor plan.
export default function MoInspect() {
  const [i, setI] = useState(0)
  const [mode, setMode] = useState<Mode>('Photos')
  const room = MO_ROOMS[i]
  const go = (d: number) => setI((v) => (v + d + MO_ROOMS.length) % MO_ROOMS.length)

  return (
    <section id="inspect" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto max-w-[1600px] px-4 py-20 sm:px-6 lg:px-10 lg:py-28">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted"><span className="text-[var(--mo-signal)]">[02]</span> Inspect</p>
            <h2 className="mt-4 font-display text-[clamp(2.4rem,5.4vw,5.5rem)] font-semibold leading-[0.9] tracking-[-0.05em] text-ink">
              Look at it <span className="font-editorial font-normal italic text-[var(--mo-signal)]">every</span> way.
            </h2>
          </div>
          <p className="max-w-sm text-ink-muted">Photos, a 360° tour, what it&rsquo;s like after dark, and the floor plan. All before you leave home.</p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Media */}
          <div className="lg:col-span-8">
            <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-paper-2 sm:aspect-[16/10]">
              <AnimatePresence mode="wait">
                <motion.div key={`${i}-${mode === 'Floor plan' ? 'plan' : 'photo'}`} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
                  {mode === 'Floor plan' ? (
                    <div className="absolute inset-0 p-6 sm:p-10"><Plan /></div>
                  ) : (
                    <DragPan
                      src={room.photo}
                      alt={`Sample ${room.type.toLowerCase()} in ${room.area}`}
                      sizes="(min-width: 1024px) 66vw, 100vw"
                      className={`absolute inset-0 transition-[filter] duration-700 ${mode === 'Night' ? 'brightness-[0.32] saturate-[0.55]' : ''}`}
                    />
                  )}
                </motion.div>
              </AnimatePresence>

              {mode === 'Night' && (
                <>
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgb(255_190_110/0.28),transparent_45%)]" />
                  <ul className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-2">
                    {NIGHT_CHECKS.map((c) => (
                      <li key={c} className="inline-flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs font-medium text-[#f1efe8] backdrop-blur-md">
                        <BadgeCheck className="h-3.5 w-3.5 text-[#8fd3ae]" aria-hidden="true" /> {c}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {mode === '360° tour' && (
                <div className="absolute inset-0 grid place-items-center bg-black/35">
                  <TourLauncher className="rounded-full bg-[var(--mo-signal)] px-6 py-3.5 font-semibold text-[var(--mo-on-signal)] hover:opacity-90">Start the 360° tour</TourLauncher>
                </div>
              )}

              <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1 font-label text-[11px] uppercase tracking-[0.12em] text-[#f1efe8] backdrop-blur-md">
                {mode === 'Photos' ? '[Drag]' : `[${mode}]`} · Sample
              </span>
              <span className="pointer-events-none absolute right-4 top-4 rounded-full bg-black/55 px-3 py-1 font-label text-[11px] tracking-[0.12em] text-[#f1efe8] backdrop-blur-md">
                {String(i + 1).padStart(2, '0')} / {String(MO_ROOMS.length).padStart(2, '0')}
              </span>
            </div>

            <div className="mt-4 flex items-center gap-3">
              <div role="tablist" aria-label="View" className="no-scrollbar flex flex-1 gap-2 overflow-x-auto">
                {MODES.map((m) => (
                  <button
                    key={m}
                    role="tab"
                    aria-selected={mode === m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`shrink-0 rounded-full border px-4 py-2 font-label text-[11px] uppercase tracking-[0.12em] transition-colors ${mode === m ? 'border-[var(--mo-signal)] bg-[var(--mo-signal)] text-[var(--mo-on-signal)]' : 'border-line text-ink-muted hover:text-ink'}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => go(-1)} aria-label="Previous room" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-ink hover:bg-ink hover:text-paper"><ArrowLeft className="h-4 w-4" /></button>
              <button type="button" onClick={() => go(1)} aria-label="Next room" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-ink hover:bg-ink hover:text-paper"><ArrowRight className="h-4 w-4" /></button>
            </div>
          </div>

          {/* Details */}
          <div className="flex flex-col lg:col-span-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-campus"><BadgeCheck className="h-4 w-4" aria-hidden="true" /> Verified agent</p>
            <AnimatePresence mode="wait">
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
                <h3 className="mt-2 font-display text-4xl font-semibold tracking-[-0.04em] text-ink">{room.type}, {room.area}</h3>
                <p className="mt-2 flex items-center gap-1.5 text-ink-muted"><Footprints className="h-4 w-4" aria-hidden="true" /> {room.walk}</p>
                <p className="mt-6 font-display text-5xl font-semibold tracking-[-0.04em] text-ink">{naira(room.rent)}<span className="text-lg font-medium text-ink-muted"> /yr</span></p>
              </motion.div>
            </AnimatePresence>
            <dl className="mt-6 divide-y divide-line border-y border-line font-label text-[12px] uppercase tracking-[0.08em]">
              {[
                ['Available', 'From Jan, confirmed this week'],
                ['Water', 'Borehole'],
                ['Power', 'Prepaid meter'],
                ['Agency fee', '₦0'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3">
                  <dt className="text-ink-muted">{k}</dt>
                  <dd className="text-right text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex flex-col gap-2 lg:mt-auto lg:pt-6">
              <Link href="/listings" className="rounded-full bg-[var(--mo-signal)] py-3.5 text-center font-semibold text-[var(--mo-on-signal)] hover:opacity-90">Schedule a viewing</Link>
              <Link href="/listings" className="rounded-full border border-line py-3.5 text-center font-semibold text-ink hover:bg-paper-2">See rooms like this</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

