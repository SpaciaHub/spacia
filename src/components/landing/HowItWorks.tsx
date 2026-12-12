import { Em } from './RevealLines'

const STEPS = [
  {
    title: <>Search <Em>by school</Em></>,
    body: 'Pick your university, then filter by area, gate, rent, room type and walking distance.',
  },
  {
    title: <>Check <Em>the cost</Em> and proof</>,
    body: 'See every fee, the photos and 360° views, and how the lister has been verified.',
  },
  {
    title: <>Book <Em>a viewing</Em></>,
    body: 'Request a date in the app. The lister confirms, and the conversation stays on record.',
  },
]

export default function HowItWorks() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <p className="pt-20 font-label text-[11px] uppercase tracking-[0.08em] text-ink-muted lg:pt-28">[05] How it works</p>
        <ol className="mt-8 grid grid-cols-1 border-t border-line md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={index} className="border-b border-line py-8 md:border-b-0 md:border-r md:px-8 md:py-10 md:first:pl-0 md:last:border-r-0 md:last:pr-0">
              <span className="font-label text-5xl font-light text-ink-muted tabular-nums">{String(index + 1).padStart(2, '0')}</span>
              <h3 className="mt-6 font-display text-3xl font-medium leading-[1.05] tracking-[-0.03em] text-ink">{step.title}</h3>
              <p className="mt-3 max-w-sm text-base leading-7 text-ink-muted">{step.body}</p>
            </li>
          ))}
        </ol>
        <div className="pb-20 lg:pb-28" />
      </div>
    </section>
  )
}
