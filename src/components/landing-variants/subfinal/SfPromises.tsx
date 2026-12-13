import { BadgeCheck, CalendarCheck, Receipt, ShieldCheck } from 'lucide-react'

const PROMISES = [
  { icon: BadgeCheck, title: 'Verified agents', body: 'Every lister is checked before a room goes live.' },
  { icon: Receipt, title: 'Every fee listed', body: 'Rent, agreement, caution and service charge, up front.' },
  { icon: CalendarCheck, title: 'Viewings tracked', body: 'Request a time and follow it to the day you go.' },
  { icon: ShieldCheck, title: 'Deposit protection', body: 'Optional: your deposit is held until you move in.' },
] as const

// Four quiet promises before the footer, in thin line icons.
export default function SfPromises() {
  return (
    <section aria-label="What Spacia checks" className="hidden border-t border-line md:block">
      <ul className="mx-auto grid max-w-[1600px] grid-cols-2 gap-x-6 gap-y-10 px-4 py-16 sm:px-6 lg:grid-cols-4 lg:px-10 lg:py-20">
        {PROMISES.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex flex-col items-center text-center">
            <Icon className="h-6 w-6 text-[var(--mo-signal)]" strokeWidth={1.25} aria-hidden="true" />
            <p className="mt-4 text-sm font-semibold text-ink">{title}</p>
            <p className="mt-2 max-w-[24ch] text-[13px] leading-5 text-ink-muted">{body}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
