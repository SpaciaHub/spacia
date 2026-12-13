'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { BadgeCheck, Box, CalendarCheck, Footprints, MapPin } from 'lucide-react'
import { PHOTOS } from '@/components/landing/content'
import { PHONE_SHOTS } from './content'

function Note({ children, className, at, p }: { children: React.ReactNode; className: string; at: number; p: MotionValue<number> }) {
  const opacity = useTransform(p, [at, at + 0.08], [0, 1])
  const scale = useTransform(p, [at, at + 0.08], [0.6, 1])
  return (
    <motion.span style={{ opacity, scale }} className={`absolute z-20 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-paper px-3.5 py-2 text-[13px] font-semibold text-ink shadow-[0_10px_30px_-12px_rgb(0_0_0/0.5)] ${className}`}>
      {children}
    </motion.span>
  )
}

// Open House's three-photo row: a listing on a phone between two real rooms.
// Pinned while you scroll: the phone tips up, the two rooms fan out from behind it, then the notes land.
export default function SfLookInside() {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const p = useTransform(scrollYProgress, (v) => (reduce ? 1 : v))

  const fan = useTransform(p, [0.05, 0.5], [1, 0])
  const leftX = useTransform(fan, (f) => `calc(var(--sf-shift) * ${f})`)
  const rightX = useTransform(fan, (f) => `calc(var(--sf-shift) * ${-f})`)
  const leftRot = useTransform(fan, [1, 0], [0, -6])
  const rightRot = useTransform(fan, [1, 0], [0, 6])
  const sideScale = useTransform(fan, [1, 0], [0.7, 1])
  const phoneY = useTransform(p, [0, 0.35], ['18%', '0%'])
  const phoneRot = useTransform(p, [0, 0.35], [38, 0])
  const phoneScale = useTransform(p, [0, 0.35], [0.82, 1])
  const wordX = useTransform(scrollYProgress, [0, 1], ['8%', '-22%'])

  const [shot, setShot] = useState(0)
  useEffect(() => {
    if (reduce) return
    const t = setInterval(() => setShot((s) => (s + 1) % PHONE_SHOTS.length), 2200)
    return () => clearInterval(t)
  }, [reduce])

  return (
    <section ref={ref} id="look" aria-label="A sample listing" className="relative h-[240vh] scroll-mt-16 border-t border-line">
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
        {/* Oversized word behind the row */}
        <motion.p aria-hidden="true" style={{ x: wordX }} className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 whitespace-nowrap font-display text-[clamp(7rem,24vw,26rem)] font-semibold leading-none tracking-[-0.06em] text-ink/[0.06]">
          Look <span className="font-editorial font-normal italic">inside</span>
        </motion.p>

        <div className="relative mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <p className="mb-6 font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted lg:mb-8">
            <span className="text-[var(--mo-signal)]">[03]</span> Sample listing
          </p>

          <div className="relative h-[540px] sm:h-[600px] lg:h-[620px] [perspective:1400px]">
            <motion.div
              style={{ x: leftX, rotate: leftRot, scale: sideScale }}
              className="absolute left-[-14%] top-20 h-[300px] w-[52%] overflow-hidden rounded-[24px] [--sf-shift:80%] sm:left-[2%] sm:h-[360px] sm:w-[30%] sm:rounded-[28px] sm:[--sf-shift:110%]"
            >
              <Image src={PHOTOS.twinRoom} alt="Sample shared room" fill sizes="(min-width: 640px) 30vw, 52vw" className="object-cover" />
            </motion.div>
            <motion.div
              style={{ x: rightX, rotate: rightRot, scale: sideScale }}
              className="absolute right-[-14%] top-28 h-[280px] w-[52%] overflow-hidden rounded-[24px] [--sf-shift:80%] sm:right-[2%] sm:h-[340px] sm:w-[30%] sm:rounded-[28px] sm:[--sf-shift:110%]"
            >
              <Image src={PHOTOS.livingRoom} alt="Sample mini flat" fill sizes="(min-width: 640px) 30vw, 52vw" className="object-cover" />
            </motion.div>

            <Note p={p} at={0.5} className="left-[6%] top-6 hidden md:inline-flex"><Footprints className="h-4 w-4 text-[var(--mo-signal)]" aria-hidden="true" /> 6 min to Gate 2</Note>
            <Note p={p} at={0.58} className="right-[8%] top-12 hidden md:inline-flex"><Box className="h-4 w-4 text-[var(--mo-signal)]" aria-hidden="true" /> 360° tour inside</Note>
            <Note p={p} at={0.66} className="bottom-28 left-[10%] hidden md:inline-flex"><BadgeCheck className="h-4 w-4 text-[var(--mo-signal)]" aria-hidden="true" /> Water source checked</Note>
            <Note p={p} at={0.74} className="bottom-20 right-[6%] hidden md:inline-flex"><CalendarCheck className="h-4 w-4 text-[var(--mo-signal)]" aria-hidden="true" /> Viewing Sat, 10:00</Note>

            {/* Phone */}
            <motion.div
              style={{ y: phoneY, rotateX: phoneRot, scale: phoneScale }}
              className="absolute left-1/2 top-0 z-10 w-[280px] -translate-x-1/2 rounded-[44px] bg-[#0a0a0a] p-2.5 shadow-[0_50px_90px_-30px_rgb(0_0_0/0.8)] ring-1 ring-white/10 sm:w-[320px]"
            >
              <div className="overflow-hidden rounded-[36px] bg-[#fbf7f1] text-left text-[#1f1b16]">
                <div className="relative h-[230px] sm:h-[250px]">
                  {PHONE_SHOTS.map((src, i) => (
                    <Image
                      key={src}
                      src={src}
                      alt={i === shot ? 'Sample self-contain in Akoka, as shown on Spacia' : ''}
                      fill
                      sizes="320px"
                      className={`object-cover transition-opacity duration-700 ${i === shot ? 'opacity-100' : 'opacity-0'}`}
                    />
                  ))}
                  <span className="absolute left-3 top-3 rounded-full bg-[#fff] px-2.5 py-1 font-label text-[11px] font-semibold tabular-nums">{shot + 1} / 14</span>
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-[#1f1b16] px-2.5 py-1 text-[11px] font-semibold text-[#fff]"><Box className="h-3 w-3" aria-hidden="true" /> 360°</span>
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1e5a3e]"><BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> Verified agent</div>
                  <p className="mt-1 text-[19px] font-bold leading-tight">Self-contain, Akoka</p>
                  <p className="mt-1 flex items-center gap-1 text-[12px] text-[#6b6257]"><MapPin className="h-3 w-3" aria-hidden="true" /> 6 min walk to UNILAG Gate 2</p>
                  <div className="mt-3 flex items-end justify-between rounded-2xl bg-[#f2eadf] px-3 py-2.5">
                    <div>
                      <p className="text-[11px] text-[#6b6257]">Total to move in</p>
                      <p className="text-[18px] font-bold">₦460,000</p>
                    </div>
                    <p className="text-[11px] font-semibold text-[#e8481b]">Agency fee ₦0</p>
                  </div>
                  <div className="mt-3 rounded-full bg-[#1e5a3e] py-3 text-center text-[14px] font-semibold text-[#fff]">Schedule viewing</div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  )
}
