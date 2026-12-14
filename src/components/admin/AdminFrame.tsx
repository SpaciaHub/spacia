'use client'

import '@/components/dashboard/dashboard.css'
import './admin.css'

// Admin pages in the "Roofline home" style. The admin header above already carries the section links,
// so this frame is only the roofline, the page title and the content. No sidebar, no cards.

export default function AdminFrame({
  eyebrow = 'Admin',
  title,
  description,
  actions,
  children,
}: {
  eyebrow?: string
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="db ad">
      <div className="db-roof ad-roof" aria-hidden="true">
        <svg className="d" viewBox="0 0 1440 140" preserveAspectRatio="none">
          <path d="M0 128H470L720 22L970 128" vectorEffect="non-scaling-stroke" />
        </svg>
        <svg className="m" viewBox="0 0 390 80" preserveAspectRatio="none">
          <path d="M0 70H70L200 12L330 70" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="db-wrap">
        <header className="db-head">
          <div className="db-head-text">
            <p className="db-eyebrow">{eyebrow}</p>
            <h1 className="db-title">{title}</h1>
            {description ? <p className="db-sub">{description}</p> : null}
          </div>
          {actions ? <div className="db-actions">{actions}</div> : null}
        </header>
        <div className="ad-body">{children}</div>
      </div>
    </div>
  )
}

// Mono heading row over a ruled list, as on the dashboard overview.
export function AdminListHead({ label, right }: { label: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="db-list-h">
      <span>{label}</span>
      {right ?? null}
    </div>
  )
}

export function AdminSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, n) => (
        <div key={n} className="db-skel" aria-hidden="true" />
      ))}
    </>
  )
}

// A row of plain filter words; the active one is underlined in orange.
export function AdminChips<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: { value: T; label: string; count?: number }[]
  onChange: (value: T) => void
  label: string
}) {
  return (
    <div className="ad-chips no-scrollbar" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value || 'all'}
          type="button"
          aria-pressed={value === o.value}
          className={value === o.value ? 'on' : undefined}
          onClick={() => onChange(o.value)}
        >
          {o.label}
          {o.count !== undefined ? <span> {o.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

export function AdminSearch({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="ad-search">
      <span className="sr-only">Search</span>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" />
        <path d="M20 20l-4.2-4.2" />
      </svg>
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  )
}
