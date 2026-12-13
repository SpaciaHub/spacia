'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { PHOTOS } from '@/components/landing/content'
import RollText from './RollText'

// One room, from afternoon to night. As you scroll the light falls, the lamps come on,
// the camera moves in and the checked details light up one by one. The clock follows the light.
const START_MIN = 14 * 60
const END_MIN = 22 * 60

// Spots on the sample bedroom photo, in percent of the frame.
const SPOTS: { id: string; label: string; note: string; x: number; y: number; at: number; left?: boolean }[] = [
  { id: 'window', label: 'Window bars fitted', note: 'Seen on video', x: 49, y: 50, at: 0.56 },
  { id: 'light', label: 'Lights and sockets work', note: 'Tested at viewing', x: 48, y: 31, at: 0.68 },
  { id: 'bed', label: 'Bed and mattress', note: 'On the checklist', x: 55, y: 62, at: 0.8, left: true },
]

// Warm lamp glows that switch on at dusk (pendant, wall lamp, desk).
const LAMPS: { x: number; y: number; r: number; delay: number; soft?: boolean }[] = [
  { x: 48, y: 35, r: 11, delay: 0 },
  { x: 71, y: 34, r: 8, delay: 0.03 },
  { x: 55, y: 60, r: 34, delay: 0.06, soft: true },
]

export function clockFromProgress(p: number) {
  const m = Math.round((START_MIN + (END_MIN - START_MIN) * Math.min(1, Math.max(0, p))) / 10) * 10
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

function Lamp({ p, x, y, r, delay, soft }: { p: MotionValue<number>; x: number; y: number; r: number; delay: number; soft?: boolean }) {
  const on = useTransform(p, [0.42 + delay, 0.5 + delay], [0, soft ? 0.35 : 1])
  return (
    <motion.div
      aria-hidden="true"
      style={{ opacity: on, left: `${x}%`, top: `${y}%`, width: `${r * 2}vmax`, height: `${r * 2}vmax` }}
      className="sf-lamp pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
    />
  )
}

function Spot({ p, s, i }: { p: MotionValue<number>; s: (typeof SPOTS)[number]; i: number }) {
  const show = useTransform(p, [s.at, s.at + 0.04], [0, 1])
  const ring = useTransform(p, [s.at, s.at + 0.06], [0.4, 1])
  return (
    <motion.div style={{ left: `${s.x}%`, top: `${s.y}%`, opacity: show }} className="absolute z-10 -translate-x-1/2 -translate-y-1/2">
      <motion.span style={{ scale: ring }} className="sf-spot relative flex h-9 w-9 items-center justify-center rounded-full border border-[#f4e6cf]/80">
        <span className="h-2 w-2 rounded-full bg-[#f4e6cf]" />
      </motion.span>
      {/* On small screens the label sits beside the marker; on large screens the rail on the right carries it. */}
      <span className={`absolute ${s.left ? 'right-11' : 'left-11'} top-1/2 w-max max-w-[42vw] -translate-y-1/2 rounded-2xl bg-black/70 px-3 py-1.5 text-[12px] leading-4 font-medium text-[#f4e6cf] lg:hidden`}>
        <span className="mr-1.5 font-label text-[10px] text-[var(--mo-signal)]">0{i + 1}</span>
        {s.label}
      </span>
    </motion.div>
  )
}

function RailItem({ p, s, i, last }: { p: MotionValue<number>; s: (typeof SPOTS)[number]; i: number; last: boolean }) {
  const lit = useTransform(p, [s.at, s.at + 0.04], [0.32, 1])
  const fill = useTransform(p, [s.at, s.at + 0.1], [0, 1])
  return (
    <motion.li style={{ opacity: lit }} className="relative flex gap-5 pb-9 last:pb-0">
      <span className="relative flex w-7 shrink-0 justify-center">
        <span className="relative z-10 mt-0.5 flex h-7 w-7 items-center justify-center rounded-full border border-[#f4e6cf]/50">
          <span className="h-1.5 w-1.5 rounded-full bg-[#f4e6cf]" />
        </span>
        {!last && (
          <>
            <span className="absolute bottom-0 top-8 w-px bg-[repeating-linear-gradient(to_bottom,rgb(244_230_207/0.4)_0_2px,transparent_2px_7px)]" />
            <motion.span style={{ scaleY: fill }} className="absolute bottom-0 top-8 w-px origin-top bg-[var(--mo-signal)]" />
          </>
        )}
      </span>
      <span>
        <span className="block font-label text-[10px] uppercase tracking-[0.16em] text-[#f4e6cf]/60">0{i + 1} · {s.note}</span>
        <span className="mt-1 block font-editorial text-[26px] italic leading-tight text-[#f4e6cf]">{s.label}</span>
      </span>
    </motion.li>
  )
}

export default function SfAfterDark() {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  // The corner clock steps aside when the footer arrives.
  const { scrollYProgress: page } = useScroll()
  const clockOpacity = useTransform(page, [0, 0.94, 0.98], [1, 1, 0])

  // Light: afternoon until 0.15, dusk to night by 0.5.
  const night = useTransform(p, [0.12, 0.5], [0, 1])
  const tint = useTransform(night, (n) => n * 0.55)
  // Camera moves in toward the window and desk.
  const zoom = useTransform(p, [0.3, 1], [1, reduce ? 1 : 1.28])
  const panX = useTransform(p, [0.3, 1], ['0%', reduce ? '0%' : '-6%'])
  const clock = useTransform(p, [0.12, 0.5], [0, 1])
  const clockText = useTransform(clock, clockFromProgress)
  // Headline fades as the details arrive; the rail takes over.
  const headOpacity = useTransform(p, [0, 0.05, 0.5, 0.58], [0.4, 1, 1, reduce ? 1 : 0.18])
  const headY = useTransform(p, [0, 0.1], [40, 0])
  const railOpacity = useTransform(p, [0.5, 0.56], [0, 1])
  const ctaOpacity = useTransform(p, [0.88, 0.95], [0, 1])
  const dayLabel = useTransform(night, [0, 0.5, 1], [1, 0, 0])
  const nightLabel = useTransform(night, [0, 0.5, 1], [0, 0, 1])
  // The vignette deepens with the night. Fading one fixed gradient (0.35 → 0.85 at the edge) is the same picture
  // as rewriting the gradient each frame, without repainting the whole screen on every scroll step.
  const vignette = useTransform(night, [0, 1], [0.35 / 0.85, 1])

  return (
    <section ref={ref} id="light" aria-labelledby="sf-light" className="sf-stage relative h-[280vh] bg-[#0b0907] text-[#f4e6cf]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* The room */}
        <motion.div style={{ scale: zoom, x: panX }} className="absolute inset-0 origin-[60%_50%] will-change-transform">
          {/* A 3:2 frame that always covers the screen, so lamp and marker positions stay on the photo at any size. */}
          <div className="absolute left-1/2 top-1/2 h-[max(100svh,66.667vw)] w-[max(100vw,150svh)] -translate-x-1/2 -translate-y-1/2">
          <Image src={PHOTOS.bedroom} alt="Sample self-contain in Akoka: bed, desk, window and wall lamp" fill sizes="100vw" className="object-cover" priority={false} />
          <motion.div aria-hidden="true" style={{ opacity: night }} className="absolute inset-0 will-change-[opacity]">
            <Image src={PHOTOS.bedroom} alt="" fill sizes="100vw" className="sf-night object-cover" />
          </motion.div>
          <motion.div aria-hidden="true" style={{ opacity: tint }} className="absolute inset-0 bg-[#0a1430] mix-blend-multiply" />
          {LAMPS.map((l, i) => (
            <Lamp key={i} p={p} {...l} />
          ))}
          {SPOTS.map((s, i) => (
            <Spot key={s.id} p={p} s={s} i={i} />
          ))}
          </div>
        </motion.div>
        <motion.div aria-hidden="true" style={{ opacity: vignette }} className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_55%_45%,transparent_35%,rgb(8_6_4/0.85)_100%)] will-change-[opacity]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-[#0b0907] via-[#0b0907]/70 to-transparent" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#0b0907] to-transparent" />

        {/* Top labels */}
        <div className="absolute inset-x-0 top-20 mx-auto flex max-w-[1600px] justify-between px-4 font-label text-[11px] uppercase tracking-[0.12em] text-[#f4e6cf]/70 sm:px-6 lg:top-24 lg:px-10">
          <span><span className="text-[var(--mo-signal)]">[02]</span> After dark</span>
          <span className="relative block h-4 w-40 text-right">
            <motion.span style={{ opacity: dayLabel }} className="absolute inset-0">Afternoon light</motion.span>
            <motion.span style={{ opacity: nightLabel }} className="absolute inset-0">Lamps on · <motion.span>{clockText}</motion.span></motion.span>
          </span>
        </div>

        {/* Headline */}
        <motion.div style={{ opacity: headOpacity, y: headY }} className="absolute inset-x-0 bottom-0 mx-auto max-w-[1600px] px-4 pb-10 sm:px-6 lg:px-10 lg:pb-14">
          <h2 id="sf-light" className="font-editorial text-[clamp(3.2rem,9vw,9.5rem)] font-normal leading-[0.88] tracking-[-0.03em]">
            <span className="block">Every corner,</span>
            <span className="block pl-[0.6em] italic text-[#ffb27a]">in any light.</span>
          </h2>
          <p className="mt-6 max-w-sm text-[15px] leading-6 text-[#f4e6cf]/75 lg:ml-[0.9em] lg:max-w-xs">
            Photos, a walkthrough and a proof checklist for each room, so you know how it feels at night before you travel.
          </p>
        </motion.div>

        {/* Rail of checked details (large screens) */}
        <motion.div style={{ opacity: railOpacity }} className="absolute right-[120px] top-1/2 hidden w-[340px] -translate-y-1/2 rounded-2xl bg-black/55 p-7 lg:block">
          <p className="mb-6 font-label text-[10px] uppercase tracking-[0.16em] text-[#f4e6cf]/60">Look closer</p>
          <ol>
            {SPOTS.map((s, i) => (
              <RailItem key={s.id} p={p} s={s} i={i} last={i === SPOTS.length - 1} />
            ))}
          </ol>
          <motion.div style={{ opacity: ctaOpacity }} className="mt-8 border-t border-[#f4e6cf]/15 pt-5">
            <Link href="/listings" className="group inline-flex items-center gap-2 text-sm font-semibold text-[#f4e6cf] hover:text-[var(--mo-signal)]">
              <RollText>See rooms near you</RollText>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </motion.div>
        </motion.div>
      </div>

      {/* The clock: fixed in the corner for the whole page, set by this room's light. */}
      <motion.p aria-hidden="true" style={{ opacity: clockOpacity }} className="sf-clock pointer-events-none fixed bottom-6 right-8 z-40 hidden font-editorial text-[44px] italic leading-none tabular-nums lg:block">
        <motion.span>{clockText}</motion.span>
      </motion.p>
    </section>
  )
}
