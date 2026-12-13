'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { ArrowUpRight, Camera, Play, Rotate3d } from 'lucide-react'
import { PHOTOS } from '@/components/landing/content'
import RollText from './RollText'

// [02] Every corner. One pinned stage that moves through the three ways a room is shown on Spacia:
// photos, a walkthrough and a 3D view. The rail on the right lights up each mode as you reach it.
// Everything animates with opacity and transform only, so the scroll stays smooth.

const MODES = [
  { id: 'photos', label: 'Photos', note: 'Real, clear shots', icon: Camera, from: 0, to: 0.36 },
  { id: 'walk', label: 'Walkthrough', note: 'Door to window', icon: Play, from: 0.36, to: 0.68 },
  { id: '3d', label: '3D view', note: 'Look all round', icon: Rotate3d, from: 0.68, to: 1 },
] as const

const GALLERY = [PHOTOS.bedroom, PHOTOS.livingRoom, PHOTOS.twinRoom] as const

// Fade a layer in at `a`, out at `b` (the first starts visible, the last stays).
// Keyframes stay inside 0..1 (scroll-linked animations reject offsets outside that range).
function ramp(points: [number, number][]) {
  const kept = points.filter(([x]) => x > 0 && x < 1)
  const at = (x: number) => {
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1]
      const [x1, y1] = points[i]
      if (x <= x1) return x <= x0 ? y0 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
    }
    return points[points.length - 1][1]
  }
  const all: [number, number][] = [[0, at(0)], ...kept, [1, at(1)]]
  return { input: all.map(([x]) => x), output: all.map(([, y]) => y) }
}

function useRamp(p: MotionValue<number>, points: [number, number][]) {
  const { input, output } = ramp(points)
  return useTransform(p, input, output)
}

function useWindow(p: MotionValue<number>, a: number, b: number, first = false, last = false) {
  const f = 0.04
  return useRamp(p, [[a - f, first ? 1 : 0], [a, 1], [b - f, 1], [b, last ? 1 : 0]])
}

function GalleryPhoto({ p, src, i }: { p: MotionValue<number>; src: string; i: number }) {
  const span = (MODES[0].to - MODES[0].from) / GALLERY.length
  const a = MODES[0].from + span * i
  const opacity = useWindow(p, a, i === GALLERY.length - 1 ? 2 : a + span + 0.04, i === 0, i === GALLERY.length - 1)
  const scale = useTransform(p, [a, a + span], [1.06, 1])
  return (
    <motion.div style={{ opacity, scale }} className="absolute inset-0 will-change-[opacity,transform]">
      <Image src={src} alt="" fill sizes="100vw" className="object-cover" priority={i === 0} />
    </motion.div>
  )
}

function RailItem({ p, m, i, last }: { p: MotionValue<number>; m: (typeof MODES)[number]; i: number; last: boolean }) {
  const lit = useRamp(p, [[m.from - 0.02, 0.35], [m.from + 0.02, 1], [m.to - 0.02, 1], [m.to + 0.02, last ? 1 : 0.55]])
  const fill = useTransform(p, [m.from, m.to], [0, 1])
  const Icon = m.icon
  return (
    <motion.li style={{ opacity: lit }} className="relative flex gap-5 pb-9 last:pb-0">
      <span className="relative flex w-8 shrink-0 justify-center">
        <span className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full border border-[#f4e6cf]/50">
          <Icon className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
        </span>
        {!last && (
          <>
            <span className="absolute bottom-0 top-9 w-px bg-[repeating-linear-gradient(to_bottom,rgb(244_230_207/0.4)_0_2px,transparent_2px_7px)]" />
            <motion.span style={{ scaleY: fill }} className="absolute bottom-0 top-9 w-px origin-top bg-[var(--mo-signal)]" />
          </>
        )}
      </span>
      <span>
        <span className="block font-label text-[10px] uppercase tracking-[0.16em] text-[#f4e6cf]/60">0{i + 1} · {m.note}</span>
        <span className="mt-1 block font-editorial text-[28px] italic leading-tight text-[#f4e6cf]">{m.label}</span>
      </span>
    </motion.li>
  )
}

function ModeChip({ p, m, last }: { p: MotionValue<number>; m: (typeof MODES)[number]; last: boolean }) {
  const lit = useRamp(p, [[m.from - 0.02, 0.4], [m.from + 0.02, 1], [m.to - 0.02, 1], [m.to + 0.02, last ? 1 : 0.4]])
  const Icon = m.icon
  return (
    <motion.li style={{ opacity: lit }} className="inline-flex items-center gap-1.5 rounded-full border border-[#f4e6cf]/40 px-3 py-1.5 text-[12px] font-medium">
      <Icon className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" /> {m.label}
    </motion.li>
  )
}

export default function SfAfterDark() {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const [photos, walk, view] = MODES

  // Photos: three shots cross-fade, each settling from a slight zoom.
  const photoOpacity = useWindow(p, photos.from, photos.to + 0.04, true)
  const photoText = useTransform(p, (v) => `${Math.min(GALLERY.length, 1 + Math.floor((v / photos.to) * GALLERY.length))} / ${GALLERY.length}`)

  // Walkthrough: the camera moves slowly into the room, with a play bar.
  const walkOpacity = useWindow(p, walk.from, walk.to + 0.04)
  const walkScale = useTransform(p, [walk.from, walk.to], [1, reduce ? 1 : 1.3])
  const walkX = useTransform(p, [walk.from, walk.to], ['0%', reduce ? '0%' : '-5%'])
  const walkBar = useTransform(p, [walk.from, walk.to], [0, 1])
  const walkTime = useTransform(walkBar, (v) => {
    const s = Math.round(v * 72)
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} / 1:12`
  })

  // 3D view: a frame wider than the screen turns across it, with a compass reading.
  const viewOpacity = useWindow(p, view.from, 2, false, true)
  const viewX = useTransform(p, [view.from, 1], ['0%', reduce ? '0%' : '-28%'])
  const heading = useTransform(p, [view.from, 1], [0, 180])
  const headingText = useTransform(heading, (d) => `${Math.round(d)}°`)
  const needle = useTransform(heading, (d) => `rotate(${d}deg)`)

  const headOpacity = useTransform(p, [0, 0.06], [0.5, 1])
  const headY = useTransform(p, [0, 0.08], [30, 0])
  const ctaOpacity = useTransform(p, [0.86, 0.93], [0, 1])

  return (
    <section ref={ref} id="corner" aria-labelledby="sf-corner" className="sf-stage relative h-[300vh] bg-[#0b0907] text-[#f4e6cf]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {/* Photos */}
        <motion.div style={{ opacity: photoOpacity }} className="absolute inset-0 will-change-[opacity]">
          {GALLERY.map((src, i) => (
            <GalleryPhoto key={src} p={p} src={src} i={i} />
          ))}
        </motion.div>

        {/* Walkthrough */}
        <motion.div style={{ opacity: walkOpacity }} className="absolute inset-0 will-change-[opacity]">
          <motion.div style={{ scale: walkScale, x: walkX }} className="absolute inset-0 origin-[55%_50%] will-change-transform">
            <Image src={PHOTOS.bedroom} alt="" fill sizes="100vw" className="object-cover" />
          </motion.div>
        </motion.div>

        {/* 3D view */}
        <motion.div style={{ opacity: viewOpacity }} className="absolute inset-0 will-change-[opacity]">
          <motion.div style={{ x: viewX }} className="absolute inset-y-0 left-0 w-[140%] will-change-transform">
            <Image src={PHOTOS.sharedRoom} alt="" fill sizes="140vw" className="object-cover" />
          </motion.div>
        </motion.div>

        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_55%_45%,transparent_40%,rgb(8_6_4/0.6)_100%)]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-[#0b0907] via-[#0b0907]/70 to-transparent" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#0b0907] to-transparent" />

        {/* Top labels: the section, and a readout for the current mode. */}
        <div className="absolute inset-x-0 top-20 mx-auto flex max-w-[1600px] justify-between px-4 font-label text-[11px] uppercase tracking-[0.12em] text-[#f4e6cf]/70 sm:px-6 lg:top-24 lg:px-10">
          <span className="whitespace-nowrap"><span className="text-[var(--mo-signal)]">[02]</span> Every corner</span>
          <span className="relative block h-4 w-36 whitespace-nowrap text-right sm:w-56">
            <motion.span style={{ opacity: photoOpacity }} className="absolute inset-0">Photo <motion.span>{photoText}</motion.span></motion.span>
            <motion.span style={{ opacity: walkOpacity }} className="absolute inset-0"><span className="hidden sm:inline">Walkthrough · </span><motion.span>{walkTime}</motion.span></motion.span>
            <motion.span style={{ opacity: viewOpacity }} className="absolute inset-0">3D view · <motion.span>{headingText}</motion.span></motion.span>
          </span>
        </div>

        {/* Walkthrough play bar */}
        <motion.div style={{ opacity: walkOpacity }} aria-hidden="true" className="absolute inset-x-4 top-[7.25rem] sm:inset-x-6 lg:inset-x-10 lg:top-[8.25rem]">
          <div className="mx-auto h-px max-w-[1520px] bg-[#f4e6cf]/20">
            <motion.div style={{ scaleX: walkBar }} className="h-px origin-left bg-[var(--mo-signal)]" />
          </div>
        </motion.div>

        {/* 3D view compass */}
        <motion.div style={{ opacity: viewOpacity }} aria-hidden="true" className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2">
          <div className="relative flex h-24 w-24 items-center justify-center rounded-full border border-[#f4e6cf]/60 bg-black/40">
            <motion.span style={{ transform: needle }} className="absolute inset-2 rounded-full">
              <span className="absolute left-1/2 top-0 h-3 w-px -translate-x-1/2 bg-[var(--mo-signal)]" />
            </motion.span>
            <span className="font-label text-[11px] uppercase tracking-[0.14em]">360°</span>
          </div>
        </motion.div>

        {/* Headline */}
        <motion.div style={{ opacity: headOpacity, y: headY }} className="absolute inset-x-0 bottom-0 mx-auto max-w-[1600px] px-4 pb-10 sm:px-6 lg:px-10 lg:pb-14">
          <h2 id="sf-corner" className="font-editorial text-[clamp(3.2rem,9vw,9.5rem)] font-normal leading-[0.88] tracking-[-0.03em]">
            <span className="block">Every corner,</span>
            <span className="block pl-[0.6em] italic text-[#ffb27a]">before you travel.</span>
          </h2>
          <p className="mt-6 max-w-sm text-[15px] leading-6 text-[#f4e6cf]/75 lg:ml-[0.9em] lg:max-w-xs">Photos, a walkthrough and a 3D view of each room.</p>
          {/* Mode chips on small screens; the rail carries them on large screens. */}
          <ul className="mt-5 flex flex-wrap gap-2 lg:hidden">
            {MODES.map((m, i) => (
              <ModeChip key={m.id} p={p} m={m} last={i === MODES.length - 1} />
            ))}
          </ul>
        </motion.div>

        {/* Rail (large screens) */}
        <div className="absolute right-[120px] top-1/2 hidden w-[320px] -translate-y-1/2 rounded-2xl bg-black/55 p-7 lg:block">
          <p className="mb-6 font-label text-[10px] uppercase tracking-[0.16em] text-[#f4e6cf]/60">See it three ways</p>
          <ol>
            {MODES.map((m, i) => (
              <RailItem key={m.id} p={p} m={m} i={i} last={i === MODES.length - 1} />
            ))}
          </ol>
          <motion.div style={{ opacity: ctaOpacity }} className="mt-8 border-t border-[#f4e6cf]/15 pt-5">
            <Link href="/listings" className="group inline-flex items-center gap-2 text-sm font-semibold text-[#f4e6cf] hover:text-[var(--mo-signal)]">
              <RollText>See rooms near you</RollText>
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
