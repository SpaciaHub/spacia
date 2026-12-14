import Link from 'next/link'
import { SpaciaMark } from '@/components/brand/SpaciaLogo'
import '@/components/dashboard/dashboard.css'
import './roofline.css'

// The dashboard's roofline frame for pages that sit outside the dashboard tabs
// (Copilot, Schools, School guide, Lister profile, Privacy). Same roof, title block and widths, no section nav.

export function Roof() {
  return (
    <div className="db-roof" aria-hidden="true">
      <svg className="d" viewBox="0 0 1440 140" preserveAspectRatio="none">
        <path d="M0 128H470L720 22L970 128" vectorEffect="non-scaling-stroke" />
      </svg>
      <svg className="m" viewBox="0 0 390 80" preserveAspectRatio="none">
        <path d="M0 70H70L200 12L330 70" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  )
}

export default function RooflinePage({
  eyebrow,
  title,
  description,
  actions,
  back,
  bare = false,
  wide = false,
  children,
}: {
  eyebrow?: React.ReactNode
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  back?: { href: string; label: string }
  // Pages without the app header (Privacy) get a small logo bar above the roof.
  bare?: boolean
  wide?: boolean
  children?: React.ReactNode
}) {
  return (
    <div className={`db rp ${wide ? 'rp-wide' : ''}`}>
      {bare ? (
        <div className="rp-bar">
          <Link href="/" aria-label="Spacia home" className="rp-bar-home">
            <SpaciaMark />
          </Link>
          <Link href="/" className="rp-link">Back to Spacia</Link>
        </div>
      ) : null}
      <Roof />
      <div className="db-wrap">
        {back ? (
          <Link href={back.href} className="rp-back">
            <span aria-hidden="true">←</span> {back.label}
          </Link>
        ) : null}
        <header className="db-head">
          <div className="db-head-text">
            {eyebrow ? <p className="db-eyebrow">{eyebrow}</p> : null}
            <h1 className="db-title">{title}</h1>
            {description ? <p className="db-sub">{description}</p> : null}
          </div>
          {actions ? <div className="db-actions">{actions}</div> : null}
        </header>
        {children ? <div className="rp-body">{children}</div> : null}
      </div>
    </div>
  )
}

// Section heading used inside these pages: mono label on the left, optional link on the right, hairline under.
export function RpSection({
  label,
  count,
  link,
  children,
  className = '',
}: {
  label: string
  count?: number
  link?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={`rp-section ${className}`}>
      <div className="db-list-h">
        <span>
          {label}
          {count !== undefined ? ` · ${count}` : ''}
        </span>
        {link}
      </div>
      {children}
    </section>
  )
}

// One-line notice in place of the old coloured alert boxes.
export function RpNotice({ tone = 'ok', children }: { tone?: 'ok' | 'bad' | 'wait'; children: React.ReactNode }) {
  if (!children) return null
  return (
    <p role={tone === 'bad' ? 'alert' : 'status'} className={`rp-notice ${tone}`}>
      <span className="rp-notice-dot" aria-hidden="true" />
      {children}
    </p>
  )
}
