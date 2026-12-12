import RevealLines, { Em } from './RevealLines'
import { SAMPLE_RECEIPT, formatNaira } from './content'

function Leader({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-baseline gap-2 ${strong ? 'text-[13px] font-bold' : ''}`}>
      <span className="shrink-0">{label}</span>
      <span className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted border-[#141412]/50" aria-hidden="true" />
      <span className="shrink-0 tabular-nums">{value}</span>
    </div>
  )
}

export default function CostReceipt() {
  const total = SAMPLE_RECEIPT.lines.reduce((sum, line) => sum + line.amount, 0)

  return (
    <section className="border-t border-line bg-paper-2">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:gap-x-10 lg:px-10 lg:py-28">
        <div className="min-w-0 lg:col-span-6 lg:col-start-1">
          <p className="font-label text-[11px] uppercase tracking-[0.08em] text-ink-muted">[02] Move-in cost</p>
          <RevealLines
            className="mt-4 font-display text-[clamp(2.75rem,5.2vw,5.5rem)] font-medium leading-[0.95] tracking-[-0.04em] text-ink"
            lines={[<span key="em">No <Em>surprise</Em> fees.</span>, 'Every naira,', 'before you call', 'anyone.']}
          />
          <p className="mt-6 max-w-md text-base leading-7 text-ink-muted">
            Rent, agency, agreement, caution and service charges are listed on every room, with the total you pay before you get the keys.
          </p>
        </div>

        <div className="relative mx-auto w-full min-w-0 max-w-[380px] lg:col-span-4 lg:col-start-8">
          {/* Handwritten note */}
          <div className="pointer-events-none mb-3 flex items-end gap-1 pl-2 text-campus xl:absolute xl:-left-4 xl:top-[42%] xl:z-10 xl:mb-0 xl:block xl:-translate-x-full xl:pl-0" aria-hidden="true">
            <p className="-rotate-3 font-hand text-2xl leading-none xl:rotate-0 xl:text-3xl">some listings: ₦0</p>
            <svg viewBox="0 0 120 40" className="mt-1 h-8 w-20 rotate-[50deg] xl:ml-auto xl:w-28 xl:rotate-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="M4 6 C 40 4, 80 12, 112 30" />
              <path d="M100 30 L113 31 L108 19" />
            </svg>
          </div>

          <div className="relative -rotate-[1.5deg] shadow-[0_18px_40px_-18px_rgb(0_0_0/0.35)]">
            {/* Tape */}
            <span className="absolute -top-3 left-1/2 z-10 h-7 w-28 -translate-x-1/2 rotate-[3deg] bg-[#e8dcbf]/80 mix-blend-multiply" aria-hidden="true" />
            <div className="torn-top bg-[#fbf9f4] px-6 pb-8 pt-10 font-label text-[12px] uppercase tracking-[0.04em] text-[#141412]">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-bold">Move-in cost</p>
                  <p className="mt-0.5 text-[#141412]/60">{SAMPLE_RECEIPT.title}</p>
                </div>
                <span className="border border-[#141412] px-1.5 py-0.5 text-[10px]">Sample</span>
              </div>
              <p className="my-4 overflow-hidden whitespace-nowrap text-[#141412]/40" aria-hidden="true">
                * * * * * * * * * * * * * * * * * * * * * * * * * *
              </p>
              <div className="space-y-2.5">
                {SAMPLE_RECEIPT.lines.map((line) => (
                  <Leader key={line.label} label={line.label} value={formatNaira(line.amount)} />
                ))}
              </div>
              <div className="my-4 border-t border-[#141412]" />
              <div className="relative">
                <Leader label="Total before move-in" value={formatNaira(total)} strong />
                {/* Hand-drawn circle around the total */}
                <svg
                  viewBox="0 0 200 60"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute -right-3 -top-3 h-[calc(100%+24px)] w-[48%] text-keke"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M20 12 C 70 0, 170 2, 192 24 C 204 44, 150 58, 92 56 C 30 54, 4 44, 10 26 C 14 16, 40 8, 70 6" />
                </svg>
              </div>
              <p className="mt-6 text-center text-[10px] text-[#141412]/50">No hidden lines · Listed before you call</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
