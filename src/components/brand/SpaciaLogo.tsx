import Link from 'next/link'
import type { CSSProperties } from 'react'

interface SpaciaLogoProps {
  href?: string
  size?: 'sm' | 'md' | 'lg'
  showWordmark?: boolean
  animate?: boolean
  tone?: 'default' | 'editorial'
  className?: string
}

// Spacia logo: squared SPACIA capitals where the I is an open door with light spilling out,
// under one orange roofline that runs in from the left and lands on the doorway.
// Everything is drawn as shapes (no font needed). Ink follows the text colour; orange is the theme signal.

const ACC = 'var(--mo-signal, #ff5a2c)'
const LOCKUP_HEIGHT = { sm: 40, md: 48, lg: 60 } as const
const MARK_HEIGHT = { sm: 30, md: 38, lg: 48 } as const

export function SpaciaMark({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 48 48" className={`shrink-0 ${className}`} style={style} aria-hidden="true">
      <path d="M5 23L24 8L43 23" fill="none" stroke={ACC} strokeWidth="4.2" strokeLinejoin="miter" strokeLinecap="square"/><rect x="22" y="22" width="11" height="20" fill={ACC}/><path d="M22 22L15 25.5V44.5L22 42Z" fill="currentColor"/>
    </svg>
  )
}

export function SpaciaWordmark({ className = '', height, animate = false }: { className?: string; height?: number; animate?: boolean }) {
  return (
    <svg
      viewBox="-22 -50 307 116"
      className={`shrink-0 ${className}`}
      style={height ? { height, width: (height * 307) / 116 } : undefined}
      aria-hidden="true"
    >
      <g>
        <path d="M-20 -5H-6L100 -44L216.5 -2.75" fill="none" stroke={ACC} strokeWidth="5.5" strokeLinejoin="miter" strokeMiterlimit="10"/>
        {animate && (
          <animate attributeName="opacity" from="0" to="1" dur="0.6s" begin="0.15s" fill="freeze" />
        )}
      </g>
      <path d="M40 5.5H5.5V30H34.5V54.5H0" fill="none" stroke="currentColor" strokeWidth="11"/><path d="M54.5 60V5.5H83.5V32H54.5" fill="none" stroke="currentColor" strokeWidth="11"/><path d="M98 60L122 0L146 60H134L122 30L110 60Z" fill="currentColor"/><path d="M193 5.5H160.5V54.5H193" fill="none" stroke="currentColor" strokeWidth="11"/><rect x="209" y="0" width="15" height="60" fill={ACC}/><path d="M209 0L202 5V63L209 60Z" fill="currentColor"/><path d="M233 60L257 0L281 60H269L257 30L245 60Z" fill="currentColor"/>
    </svg>
  )
}

export default function SpaciaLogo({ href = '/', size = 'md', showWordmark = true, animate = false, tone = 'default', className = '' }: SpaciaLogoProps) {
  const ink = tone === 'editorial' ? 'text-ink' : 'text-zinc-50'
  return (
    <Link href={href} className={`inline-flex items-center ${ink} transition-opacity hover:opacity-85 ${className}`} aria-label="Spacia home">
      {showWordmark ? (
        <SpaciaWordmark height={LOCKUP_HEIGHT[size]} animate={animate} />
      ) : (
        <SpaciaMark style={{ height: MARK_HEIGHT[size], width: MARK_HEIGHT[size] }} />
      )}
    </Link>
  )
}
