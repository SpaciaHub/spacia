'use client'

import { motion, useReducedMotion } from 'framer-motion'

// Hand-drawn style line plan of a self-contain: room, bathroom, kitchenette, entrance.
export default function FloorPlan({ className = '' }: { className?: string }) {
  const reduce = useReducedMotion()
  const draw = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { pathLength: 0, opacity: 0 },
          animate: { pathLength: 1, opacity: 1 },
          transition: { pathLength: { duration: 1.4, delay, ease: [0.65, 0, 0.35, 1] as const }, opacity: { duration: 0.2, delay } },
        }

  return (
    <svg viewBox="0 0 720 480" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      {/* Grid */}
      <g opacity="0.12" strokeWidth="1">
        {Array.from({ length: 17 }).map((_, i) => (
          <line key={`v${i}`} x1={40 + i * 40} y1="20" x2={40 + i * 40} y2="460" />
        ))}
        {Array.from({ length: 11 }).map((_, i) => (
          <line key={`h${i}`} x1="20" y1={40 + i * 40} x2="700" y2={40 + i * 40} />
        ))}
      </g>

      {/* Outer walls with a window gap on top and the entrance on the bottom */}
      <motion.path d="M80 80 H250 M370 80 H640 V400 H330 M250 400 H80 V80" strokeWidth="7" {...draw(0)} />
      {/* Window */}
      <motion.path d="M250 76 H370 M250 84 H370" strokeWidth="2" {...draw(0.5)} />
      {/* Entrance door swing */}
      <motion.path d="M250 400 L250 330 M250 330 A70 70 0 0 1 320 400" strokeWidth="2" {...draw(0.7)} />
      {/* Bathroom partition and door */}
      <motion.path d="M480 80 V200 M480 250 V260 H640" strokeWidth="5" {...draw(0.4)} />
      <motion.path d="M480 200 L530 200 M530 200 A50 50 0 0 1 480 250" strokeWidth="2" {...draw(0.9)} />
      {/* Bed */}
      <motion.path d="M110 110 H270 V300 H110 Z M110 150 H270 M125 118 H180 V142 H125 Z M200 118 H255 V142 H200 Z" strokeWidth="2" {...draw(0.8)} />
      {/* Wardrobe */}
      <motion.path d="M110 330 H200 V385 H110 Z M155 330 V385" strokeWidth="2" {...draw(1)} />
      {/* Desk and chair */}
      <motion.path d="M330 110 H440 V160 H330 Z M365 175 H405 V210 H365 Z" strokeWidth="2" {...draw(1.1)} />
      {/* Toilet and shower */}
      <motion.path d="M590 110 m-22 0 a22 28 0 1 0 44 0 a22 28 0 1 0 -44 0 M572 92 H608" strokeWidth="2" {...draw(1.2)} />
      <motion.path d="M500 100 H560 V170 H500 Z M500 100 L560 170" strokeWidth="1.5" {...draw(1.3)} />
      {/* Kitchenette counter */}
      <motion.path d="M500 290 H630 V340 H500 Z M540 315 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0" strokeWidth="2" {...draw(1.4)} />

      {/* Dimensions */}
      <g strokeWidth="1" opacity="0.7">
        <path d="M80 50 H640 M80 44 V56 M640 44 V56" />
        <path d="M50 80 V400 M44 80 H56 M44 400 H56" />
      </g>
      <g fill="currentColor" stroke="none" fontFamily="var(--font-landing-mono), monospace" fontSize="12" letterSpacing="1">
        <text x="360" y="42" textAnchor="middle">4.2 m</text>
        <text x="38" y="244" textAnchor="middle" transform="rotate(-90 38 244)">3.6 m</text>
        <text x="190" y="235" textAnchor="middle" opacity="0.7">ROOM</text>
        <text x="560" y="230" textAnchor="middle" opacity="0.7">BATH</text>
        <text x="565" y="370" textAnchor="middle" opacity="0.7">KITCHENETTE</text>
        <text x="285" y="430" textAnchor="middle" opacity="0.7">ENTRANCE</text>
      </g>
    </svg>
  )
}
