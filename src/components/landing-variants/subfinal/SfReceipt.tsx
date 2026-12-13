'use client'

import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import RevealLines, { Em } from '@/components/landing/RevealLines'
import { SAMPLE_RECEIPT } from '@/components/landing/content'
import { naira } from './content'

const total = SAMPLE_RECEIPT.lines.reduce((sum, line) => sum + line.amount, 0)
const STEP = 0.07

function Line({ label, amount, i, p }: { label: string; amount: number; i: number; p: MotionValue<number> }) {
  const start = 0.32 + i * STEP
  const opacity = useTransform(p, [start, start + 0.05], [0, 1])
  const x = useTransform(p, [start, start + 0.05], [-8, 0])
  return (
    <motion.div style={{ opacity, x }} className="flex items-baseline gap-2">
      <span className="shrink-0">{label}</span>
      <span className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted border-[#141412]/50" aria-hidden="true" />
      <span className="shrink-0 tabular-nums">{naira(amount)}</span>
    </motion.div>
  )
}

// The main landing's move-in receipt. It prints out of a slot as you scroll, line by line, and the total counts up.
export default function SfReceipt() {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'center 0.5'] })
  const p = useTransform(scrollYProgress, (v) => (reduce ? 1 : v))

  const printed = useTransform(p, [0.05, 0.35], ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'])
  const paperY = useTransform(p, [0.05, 0.35], ['-60%', '0%'])
  const totalStart = 0.32 + SAMPLE_RECEIPT.lines.length * STEP
  const totalOpacity = useTransform(p, [totalStart, totalStart + 0.04], [0, 1])
  const count = useTransform(p, [totalStart, 0.95], [0, total])
  const countText = useTransform(count, (v) => naira(Math.round(v / 5000) * 5000))
  const circle = useTransform(p, [0.93, 1], [0, 1])
  const noteOpacity = useTransform(p, [0.4, 0.5], [0, 1])

  return (
    <section ref={ref} id="cost" aria-labelledby="sf-cost" className="relative scroll-mt-16 overflow-hidden border-t border-line bg-paper-2">
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:gap-x-10 lg:px-10 lg:py-32">
        <div className="min-w-0 lg:col-span-6">
          <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted"><span className="text-[var(--mo-signal)]">[04]</span> Move-in cost</p>
          <RevealLines
            className="mt-4 font-display text-[clamp(2.9rem,6vw,6.5rem)] font-semibold leading-[0.9] tracking-[-0.05em] text-ink"
            lines={[
              <span key="em">
                No <Em><span className="text-[var(--mo-signal)]">surprise</span></Em> fees.
              </span>,
              'Every naira,',
              'before you call',
              'anyone.',
            ]}
          />
          <p id="sf-cost" className="mt-6 max-w-md text-base leading-7 text-ink-muted sm:text-lg">
            Rent, agency, agreement, caution and service charges are listed on every room, with the total you pay before you get the keys.
          </p>
        </div>

        <div className="relative mx-auto w-full min-w-0 max-w-[400px] lg:col-span-5 lg:col-start-8">
          {/* Handwritten note */}
          <motion.div style={{ opacity: noteOpacity }} className="pointer-events-none mb-3 flex items-end gap-1 pl-2 text-[var(--mo-signal)] xl:absolute xl:-left-6 xl:top-[46%] xl:z-10 xl:mb-0 xl:block xl:-translate-x-full xl:pl-0" aria-hidden="true">
            <p className="-rotate-3 font-hand text-2xl leading-none xl:rotate-0 xl:text-3xl">some listings: ₦0</p>
            <svg viewBox="0 0 120 40" className="mt-1 h-8 w-20 rotate-[50deg] xl:ml-auto xl:w-28 xl:rotate-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="M4 6 C 40 4, 80 12, 112 30" />
              <path d="M100 30 L113 31 L108 19" />
            </svg>
          </motion.div>

          {/* Printer slot */}
          <div className="relative z-10 mx-[-14px] flex h-9 items-center justify-between rounded-[10px] bg-[#0b0b0a] px-4 shadow-[0_10px_30px_-10px_rgb(0_0_0/0.6)] ring-1 ring-white/10">
            <span className="font-label text-[10px] uppercase tracking-[0.18em] text-[#8e8b83]">Spacia · move-in cost</span>
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--mo-signal)] shadow-[0_0_10px_var(--mo-signal)]" aria-hidden="true" />
          </div>

          <motion.div style={{ clipPath: printed }} className="relative -mt-2">
            <motion.div style={{ y: paperY }} className="-rotate-[1deg] shadow-[0_24px_50px_-20px_rgb(0_0_0/0.6)]">
              <div className="bg-[#fbf9f4] px-6 pb-8 pt-8 font-label text-[12px] uppercase tracking-[0.04em] text-[#141412]">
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
                  {SAMPLE_RECEIPT.lines.map((line, i) => (
                    <Line key={line.label} label={line.label} amount={line.amount} i={i} p={p} />
                  ))}
                </div>
                <div className="my-4 border-t border-[#141412]" />
                <motion.div style={{ opacity: totalOpacity }} className="relative">
                  <div className="flex items-baseline gap-2 text-[13px] font-bold">
                    <span className="shrink-0">Total before move-in</span>
                    <span className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted border-[#141412]/50" aria-hidden="true" />
                    <motion.span className="shrink-0 tabular-nums">{countText}</motion.span>
                    <span className="sr-only">{naira(total)}</span>
                  </div>
                  <svg viewBox="0 0 200 60" preserveAspectRatio="none" className="pointer-events-none absolute -right-3 -top-3 h-[calc(100%+24px)] w-[48%] text-[var(--mo-signal)]" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                    <motion.path style={{ pathLength: circle }} d="M20 12 C 70 0, 170 2, 192 24 C 204 44, 150 58, 92 56 C 30 54, 4 44, 10 26 C 14 16, 40 8, 70 6" />
                  </svg>
                </motion.div>
                <p className="mt-6 text-center text-[10px] text-[#141412]/50">No hidden lines · Listed before you call</p>
              </div>
              {/* Torn bottom edge */}
              <div className="h-3 bg-[#fbf9f4] [clip-path:polygon(0_0,100%_0,100%_40%,96%_100%,92%_30%,88%_90%,84%_20%,80%_100%,76%_40%,72%_90%,68%_20%,64%_100%,60%_30%,56%_90%,52%_20%,48%_100%,44%_40%,40%_90%,36%_20%,32%_100%,28%_30%,24%_90%,20%_20%,16%_100%,12%_40%,8%_90%,4%_20%,0_100%)]" aria-hidden="true" />
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
