'use client'

import { useRef } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'

// The homepage's walk map, drawn for one room: room pin, a route that draws itself, and the gate on the campus edge.
// Schematic only: listings have no coordinates yet, so nothing here is to scale.
export default function SfRoute({
  minutes,
  gate,
  university,
  area,
  className = '',
}: {
  minutes: number
  gate: string
  university: string
  area: string
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { amount: 0.4, once: true })
  const reduce = useReducedMotion()
  // Longer walks start further left, so the route length follows the minutes.
  const t = Math.max(0, Math.min(1, (minutes - 2) / 18))
  const pin = { x: 760 - t * 560, y: 560 - t * 120 }
  const end = { x: 1010, y: 430 }
  const path = `M${pin.x} ${pin.y} C${pin.x + 140} ${pin.y - 10} ${pin.x + 120} ${end.y + 90} ${(pin.x + end.x) / 2} ${end.y + 60} S${end.x - 60} ${end.y} ${end.x} ${end.y}`
  const draw = reduce ? 1 : inView ? 1 : 0

  return (
    <div ref={ref} className={`relative overflow-hidden bg-[var(--sf-map)] ${className}`}>
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" role="img" aria-label={`Schematic map: about ${minutes} minutes on foot from ${area} to ${gate}, ${university}. Not to scale.`}>
        <g stroke="var(--sf-map-grid)" strokeWidth="2" fill="none">
          {Array.from({ length: 18 }).map((_, i) => (
            <path key={`h${i}`} d={`M0 ${i * 55 + 20} L1600 ${i * 55 + 20 + (i % 3) * 14}`} />
          ))}
          {Array.from({ length: 24 }).map((_, i) => (
            <path key={`v${i}`} d={`M${i * 72 + 10} 0 L${i * 72 + 30 - (i % 4) * 8} 900`} />
          ))}
        </g>
        <path d="M0 700 C400 660 700 760 1600 700" stroke="var(--sf-map-road)" strokeWidth="14" fill="none" />
        <path d="M480 0 C520 300 460 600 520 900" stroke="var(--sf-map-road)" strokeWidth="10" fill="none" />
        <path d="M0 330 C300 310 700 370 980 350" stroke="var(--sf-map-road)" strokeWidth="8" fill="none" />

        <path d="M1020 140 L1560 110 L1600 600 L1140 660 L1000 470 Z" fill="var(--sf-campus)" stroke="var(--sf-campus-edge)" strokeWidth="2" />
        <text x="1300" y="380" fill="var(--sf-campus-ink)" fontFamily="var(--font-landing-mono)" fontSize="34" letterSpacing="6" textAnchor="middle">{university.toUpperCase()}</text>

        <circle cx={pin.x} cy={pin.y} r="260" fill="none" stroke="var(--sf-map-ink)" strokeOpacity="0.18" strokeDasharray="6 10" strokeWidth="2" />

        <path d={path} stroke="var(--sf-map-ink)" strokeOpacity="0.15" strokeWidth="6" fill="none" strokeLinecap="round" />
        <motion.path
          d={path}
          stroke="var(--mo-signal)"
          strokeWidth="7"
          fill="none"
          strokeLinecap="round"
          initial={{ pathLength: reduce ? 1 : 0 }}
          animate={{ pathLength: draw }}
          transition={{ duration: 1.4 + minutes * 0.06, ease: [0.45, 0, 0.2, 1], delay: 0.2 }}
        />

        <circle cx={end.x} cy={end.y} r="12" fill="var(--sf-campus-ink)" />
        <text x={end.x + 22} y={end.y - 14} fill="var(--sf-map-ink)" fontFamily="var(--font-landing-mono)" fontSize="22">{gate.toUpperCase()}</text>

        <circle cx={pin.x} cy={pin.y} r="22" fill="var(--sf-map-ink)" />
        <circle cx={pin.x} cy={pin.y} r="9" fill="var(--sf-map)" />
        <text x={pin.x - 10} y={pin.y + 60} fill="var(--sf-map-ink)" fontFamily="var(--font-landing-mono)" fontSize="22">THIS ROOM · {area.toUpperCase()}</text>
      </svg>

      <div className="pointer-events-none absolute left-5 top-5 sm:left-7 sm:top-7">
        <p className="font-label text-[10px] uppercase tracking-[0.14em] text-[var(--sf-map-muted)]">On foot</p>
        <p className="mt-1 flex items-baseline gap-2 font-display font-semibold leading-[0.85] tracking-[-0.06em] text-[var(--sf-map-ink)]">
          <span className="text-[clamp(3.5rem,7vw,6rem)] tabular-nums">{minutes}</span>
          <span className="font-editorial text-[clamp(1.5rem,2.6vw,2.4rem)] font-normal italic tracking-[-0.02em] text-[var(--mo-signal)]">min</span>
        </p>
        <p className="mt-1 font-label text-[11px] uppercase tracking-[0.1em] text-[var(--sf-map-ink)]">to {gate}</p>
      </div>
      <p className="absolute bottom-3 right-4 font-label text-[10px] uppercase tracking-[0.14em] text-[var(--sf-map-muted)]">Not to scale</p>
    </div>
  )
}
