'use client'

import { useEffect, useRef, useState } from 'react'
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { WALKS, type Walk } from './content'

function Readout({ walk, progress }: { walk: Walk; progress: ReturnType<typeof useMotionValue<number>> }) {
  const mins = useTransform(progress, (v) => Math.max(1, Math.round(v * walk.minutes)))
  const metres = useTransform(progress, (v) => Math.round((v * walk.metres) / 10) * 10)
  return (
    <div>
      <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted">
        {walk.room} · {walk.area} <span className="text-[var(--mo-signal)]">→</span> {walk.gate}
      </p>
      <p className="mt-2 flex items-baseline gap-3 font-display font-semibold leading-[0.85] tracking-[-0.06em] text-ink">
        <motion.span className="text-[clamp(5rem,9vw,9rem)] tabular-nums">{mins}</motion.span>
        <span className="font-editorial text-[clamp(2rem,4vw,3.5rem)] font-normal italic tracking-[-0.02em] text-[var(--mo-signal)]">min walk</span>
      </p>
      <p className="mt-3 font-label text-sm uppercase tracking-[0.1em] text-ink">
        <motion.span className="tabular-nums">{metres}</motion.span> m to {walk.gate}
      </p>
    </div>
  )
}

// Viewfinder's walking map, redrawn in this palette. Pick a sample room and the route draws itself to the nearest gate.
export default function SfWalk() {
  const [active, setActive] = useState(0)
  const walk = WALKS[active]
  const box = useRef<HTMLDivElement>(null)
  const route = useRef<SVGPathElement>(null)
  const inView = useInView(box, { amount: 0.45 })
  const reduce = useReducedMotion()
  const progress = useMotionValue(0)
  const dashOffset = useTransform(progress, (v) => 1 - v)
  // Ring labels sit on the side of the rings that faces the middle of the map, so they stay in view.
  const toMid = Math.atan2(450 - walk.pin.y, 800 - walk.pin.x) + 0.5
  const ring = { x: Math.cos(toMid), y: Math.sin(toMid) }
  const [dot, setDot] = useState<{ x: number; y: number }>(walk.pin)

  useEffect(() => {
    const unsub = progress.on('change', (v) => {
      const el = route.current
      if (!el) return
      const pt = el.getPointAtLength(el.getTotalLength() * v)
      setDot({ x: pt.x, y: pt.y })
    })
    return unsub
  }, [progress])

  useEffect(() => {
    if (!inView) return
    progress.set(0)
    setDot(walk.pin)
    if (reduce) {
      progress.set(1)
      return
    }
    const a = animate(progress, 1, { duration: 1.4 + walk.minutes * 0.1, ease: [0.45, 0, 0.2, 1], delay: 0.2 })
    return () => a.stop()
  }, [inView, active, reduce, progress, walk])

  return (
    <section id="walk" aria-labelledby="sf-walk" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto max-w-[1600px] px-4 py-20 sm:px-6 lg:px-10 lg:py-28">
        <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted"><span className="text-[var(--mo-signal)]">[03]</span> Walk</p>
        <h2 id="sf-walk" className="mt-4 font-display text-[clamp(2.6rem,6vw,6rem)] font-semibold leading-[0.9] tracking-[-0.05em] text-ink">
          The walk <span className="font-editorial font-normal italic text-[var(--mo-signal)]">to</span> campus.
        </h2>
        <p className="mt-4 max-w-md text-lg text-ink-muted">Distance and walking time to the nearest gate, on a map.</p>

        <div className="mt-10 grid gap-8 lg:mt-14 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:items-stretch lg:gap-12">
          <div className="flex flex-col gap-8 lg:justify-between">
            <div role="tablist" aria-label="Sample rooms" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0 lg:flex-col">
              {WALKS.map((w, i) => (
                <button
                  key={w.id}
                  role="tab"
                  aria-selected={active === i}
                  onClick={() => setActive(i)}
                  className={`flex shrink-0 items-baseline justify-between gap-6 rounded-full border px-5 py-2.5 text-left transition-colors lg:rounded-xl lg:py-3.5 ${active === i ? 'border-[var(--mo-signal)] bg-[var(--mo-signal)] text-[var(--mo-on-signal)]' : 'border-line text-ink hover:border-ink'}`}
                >
                  <span>
                    <span className="block font-label text-[10px] uppercase tracking-[0.12em] opacity-70">{w.area}</span>
                    <span className="block text-sm font-semibold">{w.room}</span>
                  </span>
                  <span className="hidden font-label text-xs tabular-nums lg:block">{w.minutes} min</span>
                </button>
              ))}
            </div>
            <div className="hidden lg:block">
              <Readout key={walk.id} walk={walk} progress={progress} />
            </div>
          </div>

        <div ref={box} className="relative self-center overflow-hidden rounded-[20px] border border-line bg-[var(--sf-map)] lg:mt-14">
          <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="block h-auto w-full max-lg:aspect-[4/3]" role="img" aria-label={`Map: ${walk.room.toLowerCase()} in ${walk.area} is a ${walk.minutes} minute walk, ${walk.metres} metres, to UNILAG ${walk.gate}. Not to scale.`}>
            <g stroke="var(--sf-map-grid)" strokeWidth="2" fill="none">
              {Array.from({ length: 18 }).map((_, i) => (
                <path key={`h${i}`} d={`M0 ${i * 55 + 20} L1600 ${i * 55 + 20 + (i % 3) * 14}`} />
              ))}
              {Array.from({ length: 24 }).map((_, i) => (
                <path key={`v${i}`} d={`M${i * 72 + 10} 0 L${i * 72 + 30 - (i % 4) * 8} 900`} />
              ))}
            </g>
            <path d="M0 640 C400 600 700 700 1600 640" stroke="var(--sf-map-road)" strokeWidth="14" fill="none" />
            <path d="M520 0 C560 300 500 600 560 900" stroke="var(--sf-map-road)" strokeWidth="10" fill="none" />
            <path d="M0 380 C300 360 700 420 960 400" stroke="var(--sf-map-road)" strokeWidth="8" fill="none" />

            {/* Campus */}
            <path d="M980 120 L1520 90 L1560 520 L1100 600 L960 420 Z" fill="var(--sf-campus)" stroke="var(--sf-campus-edge)" strokeWidth="2" />
            <text x="1250" y="330" fill="var(--sf-campus-ink)" fontFamily="var(--font-landing-mono)" fontSize="30" letterSpacing="6" textAnchor="middle">UNILAG</text>

            {/* Gates */}
            {WALKS.map((w) => (
              <g key={w.gate} opacity={w.id === walk.id ? 1 : 0.45}>
                <circle cx={w.end.x} cy={w.end.y} r="10" fill="var(--sf-campus-ink)" />
                <text x={w.end.x + 18} y={w.end.y + 7} fill="var(--sf-map-ink)" fontFamily="var(--font-landing-mono)" fontSize="20">{w.gate.toUpperCase()}</text>
              </g>
            ))}

            {/* Walk rings around the room */}
            <motion.g animate={{ x: walk.pin.x, y: walk.pin.y }} initial={false} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
              <circle r="300" fill="none" stroke="var(--sf-map-ink)" strokeOpacity="0.22" strokeDasharray="6 10" strokeWidth="2" />
              <circle r="600" fill="none" stroke="var(--sf-map-ink)" strokeOpacity="0.12" strokeDasharray="6 10" strokeWidth="2" />
              <text x={ring.x * 300} y={ring.y * 300} fill="var(--sf-map-muted)" fontFamily="var(--font-landing-mono)" fontSize="18" textAnchor="middle">5 MIN</text>
              <text x={ring.x * 600} y={ring.y * 600} fill="var(--sf-map-muted)" fontFamily="var(--font-landing-mono)" fontSize="18" textAnchor="middle">10 MIN</text>
            </motion.g>

            {/* Route */}
            <path d={walk.path} stroke="var(--sf-map-ink)" strokeOpacity="0.15" strokeWidth="6" fill="none" strokeLinecap="round" />
            <motion.path ref={route} key={walk.id} d={walk.path} pathLength={1} strokeDasharray="1 1" style={{ strokeDashoffset: dashOffset }} stroke="var(--mo-signal)" strokeWidth="7" fill="none" strokeLinecap="round" />

            {/* Room pin and walker */}
            <circle cx={walk.pin.x} cy={walk.pin.y} r="20" fill="var(--sf-map-ink)" />
            <circle cx={walk.pin.x} cy={walk.pin.y} r="8" fill="var(--sf-map)" />
            <text x={walk.pin.x + 30} y={walk.pin.y + 46} fill="var(--sf-map-ink)" fontFamily="var(--font-landing-mono)" fontSize="20">SAMPLE ROOM · {walk.area.toUpperCase()}</text>
            <circle cx={dot.x} cy={dot.y} r="22" fill="var(--mo-signal)" fillOpacity="0.25" />
            <circle cx={dot.x} cy={dot.y} r="11" fill="var(--mo-signal)" />
          </svg>

          <p className="absolute bottom-3 right-4 font-label text-[10px] uppercase tracking-[0.14em] text-[var(--sf-map-muted)]">Not to scale</p>
        </div>

          <div className="lg:hidden">
            <Readout key={walk.id} walk={walk} progress={progress} />
          </div>
        </div>
      </div>
    </section>
  )
}
