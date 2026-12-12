'use client'

import Image from 'next/image'
import { motion, useReducedMotion } from 'framer-motion'
import { Check } from 'lucide-react'
import RevealLines, { Em } from './RevealLines'
import { PHOTOS } from './content'

// Points are percentages of the photo. Labels sit on the left or right edge.
const CALLOUTS = [
  { label: 'Window · natural light', point: [22, 30], side: 'left', y: 12 },
  { label: 'Air conditioner', point: [56, 22], side: 'right', y: 9 },
  { label: 'Bedside table + lamps', point: [65, 57], side: 'right', y: 40 },
  { label: 'Two single beds', point: [82, 66], side: 'right', y: 82 },
  { label: 'Laminate floor', point: [27, 88], side: 'left', y: 70 },
] as const

// The real room proof checklist every listing fills in.
const CHECKLIST = ['Bedroom', 'Bathroom', 'Kitchen', 'Compound / entrance', 'Water source', 'Meter / power setup']

export default function ProofCallouts() {
  const reduce = useReducedMotion()

  return (
    <section className="border-t border-line">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:gap-x-10 lg:px-10 lg:py-28">
        <div className="lg:col-span-3">
          <p className="font-label text-[11px] uppercase tracking-[0.08em] text-ink-muted">[01] Proof</p>
          <RevealLines
            className="mt-4 font-display text-4xl font-medium leading-[1] tracking-[-0.035em] text-ink sm:text-5xl"
            lines={['Every listing', 'shows the parts', <span key="em">that usually get <Em>hidden.</Em></span>]}
          />
        </div>

        <figure className="lg:col-span-6">
          <div className="photo-grain relative aspect-[3/2] w-full overflow-hidden bg-paper-2">
            <Image
              src={PHOTOS.twinRoom}
              alt="A shared room with two single beds, a window, an air conditioner and bedside lamps"
              fill
              sizes="(min-width: 1024px) 46vw, 100vw"
              className="object-cover"
            />
            <svg className="pointer-events-none absolute inset-0 hidden h-full w-full sm:block" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {CALLOUTS.map((callout, index) => {
                const [x, y] = callout.point
                const anchorX = callout.side === 'left' ? 2 : 98
                return (
                  <motion.path
                    key={callout.label}
                    d={`M${anchorX} ${callout.y} H${x} V${y}`}
                    stroke="white"
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                    fill="none"
                    initial={reduce ? false : { pathLength: 0 }}
                    whileInView={{ pathLength: 1 }}
                    viewport={{ once: true, amount: 0.5 }}
                    transition={{ duration: 0.7, delay: 0.3 + index * 0.25, ease: 'easeInOut' }}
                  />
                )
              })}
            </svg>
            {CALLOUTS.map((callout, index) => {
              const [x, y] = callout.point
              return (
                <motion.div
                  key={callout.label}
                  initial={reduce ? false : { opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{ duration: 0.3, delay: 0.2 + index * 0.25 }}
                >
                  <span
                    className="absolute flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center bg-white font-label text-[10px] text-[#141412]"
                    style={{ left: `${x}%`, top: `${y}%` }}
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                  <span
                    className={`absolute hidden -translate-y-1/2 bg-white px-1.5 py-0.5 font-label text-[10px] uppercase tracking-[0.06em] text-[#141412] sm:block ${
                      callout.side === 'left' ? 'left-[2%]' : 'right-[2%]'
                    }`}
                    style={{ top: `${callout.y}%` }}
                  >
                    [+] {callout.label}
                  </span>
                </motion.div>
              )
            })}
          </div>
          <ol className="mt-4 grid grid-cols-1 gap-y-1 font-label text-[11px] uppercase tracking-[0.06em] text-ink-muted sm:hidden">
            {CALLOUTS.map((callout, index) => (
              <li key={callout.label}>
                <span className="text-ink">{String(index + 1).padStart(2, '0')}</span> {callout.label}
              </li>
            ))}
          </ol>
          <figcaption className="mt-3 font-label text-[11px] uppercase tracking-[0.08em] text-ink-muted">
            <span className="text-ink">[Sample]</span> Bedroom proof photo, labelled
          </figcaption>
        </figure>

        <div className="flex flex-col justify-between gap-8 lg:col-span-3">
          <p className="text-base leading-7 text-ink-muted">
            Listers photograph each part of the property before it goes live. Listings with missing proof are marked, so you know what you have not seen yet.
          </p>
          <ul className="border-t border-line">
            {CHECKLIST.map((item) => (
              <li key={item} className="flex items-center justify-between border-b border-line py-2.5 text-sm text-ink">
                {item}
                <Check className="h-4 w-4 text-campus" aria-label="shown" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
