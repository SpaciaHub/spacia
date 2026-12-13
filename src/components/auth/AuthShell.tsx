'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { SpaciaMark } from '@/components/brand/SpaciaLogo'

// The roof from the logo, stretched across the page. The flat line runs in from the left; the pitched part fills with `progress` (0 to 1).
function Roof({ progress }: { progress: number }) {
  const reduce = useReducedMotion()
  const transition = { duration: reduce ? 0 : 0.9, ease: [0.16, 1, 0.3, 1] as const }
  const draw = (flat: string, pitch: string, viewBox: string, cls: string, width: number) => (
    <svg className={cls} viewBox={viewBox} preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <path d={flat} fill="none" stroke="var(--mo-signal)" strokeWidth={width} />
      <path d={pitch} fill="none" stroke="var(--sp-line)" strokeWidth={width} strokeLinejoin="miter" />
      <motion.path
        d={pitch}
        fill="none"
        stroke="var(--mo-signal)"
        strokeWidth={width}
        strokeLinejoin="miter"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: Math.max(0.001, Math.min(1, progress)) }}
        transition={transition}
      />
    </svg>
  )
  return (
    <div className="au-roof">
      {draw('M-3000 160H440', 'M440 160L720 22L1000 160', '0 0 1440 166', 'd', 4)}
      {draw('M-600 86H48', 'M48 86L195 10L342 86', '0 0 390 90', 'm', 3)}
    </div>
  )
}

export default function AuthShell({
  progress = 1,
  aside,
  children,
}: {
  progress?: number
  aside?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="au">
      <header className="au-top">
        <Link href="/" className="au-home" aria-label="Spacia home">
          <SpaciaMark />
        </Link>
        {aside ?? <span className="au-tag wide">Find your space <b>before</b> you arrive</span>}
      </header>
      <Roof progress={progress} />
      <main className="au-main">
        <motion.div
          className="au-col"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
        >
          {children}
        </motion.div>
      </main>
    </div>
  )
}

export function AuthError({ message }: { message: string }) {
  if (!message) return null
  return (
    <motion.p role="alert" className="au-error" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>
      {message}
    </motion.p>
  )
}

export function AuthButton({ loading, children, loadingText, disabled }: { loading?: boolean; children: React.ReactNode; loadingText: string; disabled?: boolean }) {
  return (
    <button type="submit" className="au-btn" disabled={loading || disabled}>
      {loading ? (
        <>
          <span className="au-spin" aria-hidden="true" />
          {loadingText}
        </>
      ) : (
        children
      )}
    </button>
  )
}
