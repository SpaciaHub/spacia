'use client'

import { motion, useReducedMotion, type Variants } from 'framer-motion'

interface RevealLinesProps {
  lines: React.ReactNode[]
  as?: 'h1' | 'h2' | 'h3'
  className?: string
  delay?: number
  // Animate on mount (hero) instead of when scrolled into view.
  immediate?: boolean
}

const EASE = [0.22, 1, 0.36, 1] as const

const MOTION_TAGS = { h1: motion.h1, h2: motion.h2, h3: motion.h3 }

// Each line slides up from behind a mask, one after another.
// The heading itself is observed, because the hidden lines have no visible area to intersect.
export default function RevealLines({ lines, as = 'h2', className = '', delay = 0, immediate = false }: RevealLinesProps) {
  const reduce = useReducedMotion()
  const Tag = MOTION_TAGS[as]

  const line: Variants = {
    hidden: { y: '105%' },
    show: (index: number) => ({ y: '0%', transition: { duration: 0.9, ease: EASE, delay: delay + index * 0.08 } }),
  }

  return (
    <Tag
      className={className}
      initial={reduce ? false : 'hidden'}
      {...(immediate ? { animate: 'show' } : { whileInView: 'show', viewport: { once: true, amount: 0.3 } })}
    >
      {lines.map((content, index) => (
        <span key={index} className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
          <motion.span className="block" variants={line} custom={index}>
            {content}
          </motion.span>
        </span>
      ))}
    </Tag>
  )
}

export function Em({ children }: { children: React.ReactNode }) {
  return <em className="font-editorial font-normal italic tracking-normal">{children}</em>
}
