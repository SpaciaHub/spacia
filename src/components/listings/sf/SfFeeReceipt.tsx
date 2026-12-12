'use client'

import { useRef } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { naira } from './listing-utils'

// The homepage's move-in receipt with this room's real numbers. It prints once, when it scrolls into view.
export default function SfFeeReceipt({ title, rows, total }: { title: string; rows: { label: string; value: number }[]; total: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.35 })
  const reduce = useReducedMotion()
  const shown = reduce || inView

  return (
    <div ref={ref} className="relative mx-auto w-full max-w-[440px]">
      <div className="relative z-10 mx-[-14px] flex h-9 items-center justify-between rounded-[10px] bg-[#0b0b0a] px-4 shadow-[0_10px_30px_-10px_rgb(0_0_0/0.6)] ring-1 ring-white/10">
        <span className="font-label text-[10px] uppercase tracking-[0.18em] text-[#8e8b83]">Spacia · move-in cost</span>
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--mo-signal)] shadow-[0_0_10px_var(--mo-signal)]" aria-hidden="true" />
      </div>
      <motion.div
        className="relative -mt-2"
        initial={reduce ? false : { clipPath: 'inset(0 0 100% 0)' }}
        animate={shown ? { clipPath: 'inset(0 0 0% 0)' } : undefined}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="-rotate-[0.6deg] shadow-[0_24px_50px_-20px_rgb(0_0_0/0.55)]">
          <div className="bg-[#fbf9f4] px-6 pb-7 pt-8 font-label text-[12px] uppercase tracking-[0.04em] text-[#141412]">
            <p className="font-bold">Move-in cost</p>
            <p className="mt-0.5 line-clamp-1 text-[#141412]/60">{title}</p>
            <p className="my-4 overflow-hidden whitespace-nowrap text-[#141412]/40" aria-hidden="true">
              * * * * * * * * * * * * * * * * * * * * * * * * * * * * * *
            </p>
            <dl className="space-y-2.5">
              {rows.map((row, i) => (
                <motion.div
                  key={row.label}
                  className={`flex items-baseline gap-2 ${row.value === 0 ? 'text-[#141412]/45' : ''}`}
                  initial={reduce ? false : { opacity: 0, x: -8 }}
                  animate={shown ? { opacity: 1, x: 0 } : undefined}
                  transition={{ delay: 0.5 + i * 0.09, duration: 0.35 }}
                >
                  <dt className="shrink-0">{row.label}</dt>
                  <span className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted border-[#141412]/50" aria-hidden="true" />
                  <dd className="shrink-0 tabular-nums">{row.value === 0 ? '₦0' : naira(row.value)}</dd>
                </motion.div>
              ))}
            </dl>
            <div className="my-4 border-t border-[#141412]" />
            <div className="relative flex items-baseline gap-2 text-[14px] font-bold">
              <span className="shrink-0">Total before move-in</span>
              <span className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted border-[#141412]/50" aria-hidden="true" />
              <span className="shrink-0 tabular-nums">{naira(total)}</span>
              <svg viewBox="0 0 200 60" preserveAspectRatio="none" className="pointer-events-none absolute -right-3 -top-3 h-[calc(100%+24px)] w-[46%] text-[var(--mo-signal)]" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                <motion.path
                  d="M20 12 C 70 0, 170 2, 192 24 C 204 44, 150 58, 92 56 C 30 54, 4 44, 10 26 C 14 16, 40 8, 70 6"
                  initial={{ pathLength: reduce ? 1 : 0 }}
                  animate={shown ? { pathLength: 1 } : undefined}
                  transition={{ delay: 0.6 + rows.length * 0.09, duration: 0.7, ease: 'easeInOut' }}
                />
              </svg>
            </div>
            <p className="mt-6 text-center text-[10px] text-[#141412]/50">Confirm this exact amount before you pay anything</p>
          </div>
          <div className="h-3 bg-[#fbf9f4] [clip-path:polygon(0_0,100%_0,100%_40%,96%_100%,92%_30%,88%_90%,84%_20%,80%_100%,76%_40%,72%_90%,68%_20%,64%_100%,60%_30%,56%_90%,52%_20%,48%_100%,44%_40%,40%_90%,36%_20%,32%_100%,28%_30%,24%_90%,20%_20%,16%_100%,12%_40%,8%_90%,4%_20%,0_100%)]" aria-hidden="true" />
        </div>
      </motion.div>
    </div>
  )
}
