'use client'

import Link from 'next/link'
import { useState } from 'react'
import { SAMPLE_ROOMS } from '@/components/landing/content'

// Stylised map of Akoka with walking rings around UNILAG's gates. Not to scale.
const PINS = [
  { x: 300, y: 420 },
  { x: 180, y: 250 },
  { x: 420, y: 560 },
  { x: 120, y: 520 },
  { x: 380, y: 330 },
]

export default function WfMap() {
  const [active, setActive] = useState(0)
  const room = SAMPLE_ROOMS[active]
  return (
    <div className="relative border-2 border-ink bg-paper-2">
      <svg viewBox="0 0 800 680" className="block h-auto w-full" role="img" aria-label="Sample map of rooms around UNILAG with 5, 10 and 15 minute walking rings from Gate 2">
        {/* Lagoon */}
        <path d="M640 0 L800 0 L800 680 L700 680 C660 560 720 420 660 300 C610 200 660 90 640 0 Z" fill="#2f5fd0" opacity="0.18" />
        <text x="735" y="360" fontSize="14" fontFamily="var(--font-landing-mono)" fill="currentColor" opacity="0.55" transform="rotate(90 735 360)" textAnchor="middle">LAGOS LAGOON</text>
        {/* Streets */}
        <g stroke="currentColor" opacity="0.18" strokeWidth="2">
          {[80, 160, 240, 320, 400, 480, 560, 640].map((y) => <line key={y} x1="0" y1={y} x2="640" y2={y - 30} />)}
          {[60, 140, 220, 300, 380, 460, 540].map((x) => <line key={x} x1={x} y1="0" x2={x + 40} y2="680" />)}
        </g>
        <path d="M0 610 C200 590 420 640 660 600" stroke="currentColor" strokeWidth="10" opacity="0.35" fill="none" />
        <text x="40" y="640" fontSize="13" fontFamily="var(--font-landing-mono)" fill="currentColor" opacity="0.6">HERBERT MACAULAY WAY</text>
        {/* Campus */}
        <path d="M470 60 L640 40 L660 300 L520 330 L460 200 Z" fill="var(--color-campus-fill)" />
        <text x="560" y="180" fontSize="22" fontWeight="800" fill="#fff" textAnchor="middle" fontFamily="var(--font-landing-sans)">UNILAG</text>
        {/* Rings from Gate 2 */}
        {[130, 260, 390].map((r, i) => (
          <g key={r}>
            <circle cx="470" cy="260" r={r} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" opacity={0.5 - i * 0.12} />
            <rect x={470 - r - 26} y="248" width="52" height="24" fill="var(--color-keke)" />
            <text x={470 - r} y="265" fontSize="13" fontWeight="700" fontFamily="var(--font-landing-mono)" fill="#111" textAnchor="middle">{(i + 1) * 5} MIN</text>
          </g>
        ))}
        <circle cx="470" cy="260" r="12" fill="currentColor" />
        <text x="488" y="250" fontSize="14" fontWeight="700" fontFamily="var(--font-landing-mono)" fill="currentColor">GATE 2</text>
        {/* Pins */}
        {PINS.map((p, i) => (
          <g key={i} role="button" tabIndex={0} aria-label={`Sample room ${i + 1}`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onClick={() => setActive(i)} className="cursor-pointer outline-none">
            <circle cx={p.x} cy={p.y} r={active === i ? 22 : 17} fill={active === i ? 'var(--color-keke)' : 'currentColor'} stroke="var(--color-paper)" strokeWidth="3" />
            <text x={p.x} y={p.y + 5} fontSize="15" fontWeight="800" textAnchor="middle" fill={active === i ? '#111' : 'var(--color-paper)'} fontFamily="var(--font-landing-sans)">{i + 1}</text>
          </g>
        ))}
      </svg>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink bg-paper px-4 py-3">
        <p className="font-label text-sm">
          <span className="mr-2 bg-keke px-1.5 py-0.5 font-bold text-[#111]">{active + 1}</span>
          {room.area} · {room.type} · {room.price} · {room.walk} walk
        </p>
        <Link href="/listings" className="font-label text-xs font-semibold uppercase tracking-wider underline underline-offset-4">View rooms →</Link>
      </div>
      <span className="absolute left-3 top-3 bg-ink px-2 py-1 font-label text-[10px] font-semibold uppercase tracking-wider text-paper">Sample map</span>
    </div>
  )
}
