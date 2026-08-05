'use client'

import { motion, useReducedMotion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'

const TONES = {
  indigo: { ring: 'bg-indigo-500/10 text-indigo-300 ring-indigo-500/20', needle: 'stroke-indigo-400' },
  emerald: { ring: 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/20', needle: 'stroke-emerald-400' },
  amber: { ring: 'bg-amber-500/10 text-amber-300 ring-amber-500/20', needle: 'stroke-amber-400' },
  blue: { ring: 'bg-blue-500/10 text-blue-300 ring-blue-500/20', needle: 'stroke-blue-400' },
} as const

/* An instrument-panel readout replacing the old flat stat tile: a springed
   needle sweeps a semicircle dial on mount. The dial is decorative scale,
   not a literal percentage for count-style metrics — the numeral beneath
   it is always the real, exact value. */
export default function LightGauge({
  label,
  value,
  max = 100,
  suffix = '',
  detail,
  icon: Icon,
  tone = 'indigo',
}: {
  label: string
  value: number
  max?: number
  suffix?: string
  detail: string
  icon: LucideIcon
  tone?: keyof typeof TONES
}) {
  const reduce = useReducedMotion()
  const fraction = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  const angle = -90 + fraction * 180
  const t = TONES[tone]

  return (
    <div
      className="rounded-xl border p-4"
      style={{
        background: 'var(--loupe-mount-bg)',
        borderColor: 'var(--loupe-mount-border)',
        boxShadow: 'var(--loupe-mount-shadow)',
      }}
    >
      <div className="mb-1 flex items-center justify-between gap-3">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--loupe-ink-secondary)' }}>
          {label}
        </span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ring-1 ${t.ring}`}>
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>

      <svg viewBox="0 0 120 68" className="mx-auto -mb-1 h-14 w-full max-w-[140px]">
        <path
          d="M 12 64 A 48 48 0 0 1 108 64"
          fill="none"
          stroke="var(--loupe-ink-secondary)"
          strokeOpacity="0.25"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <motion.g
          initial={reduce ? false : { rotate: -90 }}
          animate={{ rotate: reduce ? angle : angle }}
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 90, damping: 14 }}
          style={{ transformOrigin: '60px 64px' }}
        >
          <line x1="60" y1="64" x2="60" y2="24" strokeWidth="2.5" strokeLinecap="round" className={t.needle} />
        </motion.g>
        <circle cx="60" cy="64" r="3.5" className={t.needle} fill="currentColor" stroke="none" />
      </svg>

      <p className="font-mono text-2xl font-bold" style={{ color: 'var(--loupe-ink)' }}>
        {value}
        {suffix}
      </p>
      <p className="mt-1 text-xs leading-5" style={{ color: 'var(--loupe-ink-secondary)' }}>
        {detail}
      </p>
    </div>
  )
}
