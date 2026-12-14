import Link from 'next/link'

// Pieces for the dashboard overview in the "Roofline home" style: plain ruled lists, no cards.
// They take ready-made rows, so the overview page keeps its own data fetching.

export type RowTone = 'ok' | 'wait' | 'bad' | 'sig'

export interface HomeRow {
  key: string
  href: string
  title: string
  sub?: string
  image?: string | null
  initial?: string
  tag?: string
  tone?: RowTone
  // Optional control on the right (e.g. a pay button). The row is then not one big link.
  action?: React.ReactNode
}

export function greeting(name?: string | null, now: Date = new Date()) {
  // Lagos time, so the greeting matches the user's day.
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Africa/Lagos' }).format(now))
  const part = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening'
  const first = name?.trim().split(/\s+/)[0]
  return first ? `${part}, ${first}.` : `${part}.`
}

export function todayLabel(now: Date = new Date()) {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' }).format(now)
}

function Lead({ row }: { row: HomeRow }) {
  if (row.image) {
    return (
      <span className="db-thumb">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={row.image} alt="" loading="lazy" />
      </span>
    )
  }
  if (row.initial !== undefined) {
    return (
      <span className="db-av" aria-hidden="true">
        {row.initial}
      </span>
    )
  }
  return null
}

export function HomeList({
  label,
  count,
  link,
  rows,
  empty,
  loading,
}: {
  label: string
  count?: number
  link?: { href: string; label: string }
  rows: HomeRow[]
  empty: React.ReactNode
  loading?: boolean
}) {
  return (
    <section>
      <div className="db-list-h">
        <span>
          {label}
          {!loading && count !== undefined ? ` · ${count}` : ''}
        </span>
        {link ? <Link href={link.href}>{link.label}</Link> : null}
      </div>
      {loading ? (
        [1, 2, 3].map((n) => <div key={n} className="db-skel" aria-hidden="true" />)
      ) : rows.length === 0 ? (
        <p className="db-empty">{empty}</p>
      ) : (
        rows.map((row) =>
          row.action ? (
            <div key={row.key} className="db-row">
              <Link href={row.href} className="contents">
                <Lead row={row} />
                <span className="db-row-main">
                  <span className="db-row-t">{row.title}</span>
                  {row.sub ? <span className="db-row-s">{row.sub}</span> : null}
                </span>
              </Link>
              {row.action}
            </div>
          ) : (
            <Link key={row.key} href={row.href} className="db-row">
              <Lead row={row} />
              <span className="db-row-main">
                <span className="db-row-t">{row.title}</span>
                {row.sub ? <span className="db-row-s">{row.sub}</span> : null}
              </span>
              {row.tag ? <span className={`db-tag ${row.tone || ''}`}>{row.tag}</span> : null}
            </Link>
          ),
        )
      )}
    </section>
  )
}

export function HomeStrip({ children, href, label }: { children: React.ReactNode; href?: string; label?: string }) {
  return (
    <div className="db-strip">
      <span>
        <span className="db-dot" aria-hidden="true" />
        {children}
      </span>
      {href && label ? <Link href={href}>{label}</Link> : null}
    </div>
  )
}

export function HomeFigure({ label, value, note, tone }: { label: string; value: React.ReactNode; note?: string; tone?: 'sig' | 'wait' | 'ok' }) {
  return (
    <div>
      <div className="db-fig-l">{label}</div>
      <div className={`db-fig-v ${tone === 'ok' ? 'ok' : ''}`}>
        {value}
        {note ? <small className={tone && tone !== 'ok' ? tone : undefined}>{note}</small> : null}
      </div>
    </div>
  )
}
