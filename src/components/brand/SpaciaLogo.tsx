import Link from 'next/link'

interface SpaciaLogoProps {
  href?: string
  size?: 'sm' | 'md' | 'lg'
  showWordmark?: boolean
  animate?: boolean
  tone?: 'default' | 'editorial'
  className?: string
}

const sizeMap = {
  sm: {
    mark: 'h-8 w-8',
    word: 'text-xl',
    dot: 'h-2 w-2',
  },
  md: {
    mark: 'h-10 w-10',
    word: 'text-2xl',
    dot: 'h-2.5 w-2.5',
  },
  lg: {
    mark: 'h-12 w-12',
    word: 'text-3xl',
    dot: 'h-3 w-3',
  },
}

function EditorialLogoContent({ size = 'md', showWordmark = true }: Pick<SpaciaLogoProps, 'size' | 'showWordmark'>) {
  const styles = sizeMap[size]

  return (
    <span className="inline-flex items-center gap-2 text-ink">
      <svg viewBox="0 0 48 48" className={`${styles.mark} shrink-0`} aria-hidden="true">
        <path d="M24 8.5 38.5 17v14L24 39.5 9.5 31V17L24 8.5Z" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M16.5 24h15c2.9 0 5.2 2.3 5.2 5.2v.4c0 3-2.4 5.4-5.4 5.4H18" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M31.5 24h-15c-2.9 0-5.2-2.3-5.2-5.2v-.4c0-3 2.4-5.4 5.4-5.4H30" fill="none" stroke="var(--color-campus)" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
      {showWordmark && <span className={`${styles.word} font-display font-semibold tracking-[-0.04em]`}>Spacia</span>}
    </span>
  )
}

function LogoContent({ size = 'md', showWordmark = true, animate = false }: Pick<SpaciaLogoProps, 'size' | 'showWordmark' | 'animate'>) {
  const styles = sizeMap[size]

  return (
    <span className={`inline-flex items-center gap-2.5 ${animate ? 'spacia-logo-draw' : ''}`}>
      <span className={`${styles.mark} relative inline-flex shrink-0 items-center justify-center rounded-2xl border border-indigo-400/30 bg-zinc-900 shadow-lg shadow-indigo-950/30 overflow-hidden`}>
        <span className="absolute inset-0 bg-gradient-to-br from-indigo-500/35 via-violet-500/20 to-emerald-400/25" />
        <svg viewBox="0 0 48 48" className="relative h-[72%] w-[72%]" aria-hidden="true">
          <path
            d="M24 8.5 38.5 17v14L24 39.5 9.5 31V17L24 8.5Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinejoin="round"
            className="spacia-logo-line spacia-logo-line-shell text-white"
          />
          <path
            d="M16.5 24h15c2.9 0 5.2 2.3 5.2 5.2v.4c0 3-2.4 5.4-5.4 5.4H18"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            className="spacia-logo-line spacia-logo-line-top text-indigo-200"
          />
          <path
            d="M31.5 24h-15c-2.9 0-5.2-2.3-5.2-5.2v-.4c0-3 2.4-5.4 5.4-5.4H30"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            className="spacia-logo-line spacia-logo-line-bottom text-emerald-300"
          />
        </svg>
        <span className={`${styles.dot} spacia-logo-dot absolute right-1.5 top-1.5 rounded-full bg-emerald-400 ring-2 ring-zinc-950`} />
      </span>
      {showWordmark && (
        <span className={`${styles.word} spacia-logo-word font-black tracking-tight text-white`}>
          Spa<span className="text-indigo-300">cia</span>
        </span>
      )}
    </span>
  )
}

export default function SpaciaLogo({ href = '/', size = 'md', showWordmark = true, animate = false, tone = 'default', className = '' }: SpaciaLogoProps) {
  return (
    <Link href={href} className={`inline-flex items-center transition-opacity hover:opacity-90 ${className}`} aria-label="Spacia home">
      {tone === 'editorial' ? (
        <EditorialLogoContent size={size} showWordmark={showWordmark} />
      ) : (
        <LogoContent size={size} showWordmark={showWordmark} animate={animate} />
      )}
    </Link>
  )
}
