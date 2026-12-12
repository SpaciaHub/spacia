'use client'

import { useEffect, useState } from 'react'

const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Lagos',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

// Live local time for the pilot campus area.
export default function LagosClock({ compact = false }: { compact?: boolean }) {
  const [time, setTime] = useState<string | null>(null)

  useEffect(() => {
    const tick = () => setTime(formatter.format(new Date()))
    tick()
    const id = window.setInterval(tick, 15_000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <span className="font-label text-[11px] uppercase tracking-[0.08em] text-ink-muted tabular-nums" suppressHydrationWarning>
      {compact ? 'Lagos' : 'Akoka, Lagos'} <span aria-hidden="true">·</span> <span className="text-ink">{time ?? '--:--'}</span> WAT
    </span>
  )
}
