'use client'

import { useId } from 'react'
import { motion } from 'framer-motion'
import { BadgeCheck } from 'lucide-react'

/* A rubber-stamp "ProofRank" mark — replaces the old floating pill +
   animated fill bar. Grunge edge comes from a static (non-per-frame)
   SVG feTurbulence/feDisplacementMap filter, not a texture image. */
export default function StampBadge({
  score,
  tier,
  text,
  border,
  className = '',
}: {
  score: number
  tier: string
  text: string
  border: string
  className?: string
}) {
  const id = `stamp-grunge-${useId().replace(/:/g, '')}`

  return (
    <motion.div
      initial={{ opacity: 0, scale: 1.15, rotate: -10 }}
      animate={{ opacity: 1, scale: 1, rotate: -6 }}
      transition={{ duration: 0.45, delay: 0.15, ease: [0.22, 1.4, 0.36, 1] }}
      className={`select-none ${className}`}
    >
      <svg width="0" height="0" className="absolute">
        <filter id={id}>
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" />
        </filter>
      </svg>
      <div
        style={{ filter: `url(#${id})` }}
        className={`flex items-center gap-1.5 rounded-[3px] border-2 bg-[var(--loupe-label-bg)]/80 px-2.5 py-1 backdrop-blur-sm ${border}`}
      >
        <BadgeCheck className={`h-3 w-3 shrink-0 ${text}`} />
        <span className={`font-mono text-[10px] font-bold uppercase tracking-wider ${text}`}>
          {score} · {tier}
        </span>
      </div>
    </motion.div>
  )
}
