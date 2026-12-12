'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import FloorPlan from '@/components/landing/FloorPlan'
import { PHOTOS } from '@/components/landing/content'
import TourLauncher from '../shared/TourLauncher'
import VfMap from './VfMap'

const CHAPTERS = [
  { title: 'Real photos and video', body: 'Natural light, every room, the bathroom and the gate. No stock shots.' },
  { title: 'Stand inside it in 360°', body: 'Turn around in the room from your phone, as many times as you need.' },
  { title: 'A floor plan with sizes', body: 'Know if your bed and desk fit before you pay for anything.' },
  { title: 'The walk to campus', body: 'Distance and walking time to the nearest gate, on a map.' },
]

function Media({ i }: { i: number }) {
  if (i === 0) return <Image src={PHOTOS.twinRoom} alt="Sample room photo" fill sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
  if (i === 1)
    return (
      <div className="absolute inset-0">
        <Image src={PHOTOS.livingRoom} alt="Sample 360° room preview" fill sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover" />
        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
          <TourLauncher className="rounded-full bg-white px-6 py-3 text-sm font-medium text-black hover:bg-white/90">Try a sample 360° tour</TourLauncher>
        </div>
      </div>
    )
  if (i === 2)
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[#e9e6dd] text-[#141412]">
        <FloorPlan className="w-[86%]" />
      </div>
    )
  return <VfMap className="absolute inset-0 h-full w-full" />
}

export default function VfInspect() {
  const [active, setActive] = useState(0)
  const refs = useRef<(HTMLLIElement | null)[]>([])

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.i))),
      { rootMargin: '-45% 0px -45% 0px' },
    )
    refs.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <section aria-labelledby="vf-inspect" className="bg-paper text-ink">
      <div className="mx-auto max-w-[1600px] px-5 py-24 lg:px-10 lg:py-32">
        <h2 id="vf-inspect" className="max-w-3xl text-4xl font-semibold leading-[1.02] tracking-[-0.03em] sm:text-6xl">
          Every listing is an inspection <span className="text-ink-muted">you can do from home.</span>
        </h2>

        <div className="mt-16 grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-20">
          {/* Sticky stage, desktop */}
          <div className="relative hidden lg:block">
            <div className="sticky top-24 aspect-[4/3] overflow-hidden rounded-3xl bg-paper-2">
              <AnimatePresence mode="wait">
                <motion.div key={active} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
                  <Media i={active} />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <ol className="flex flex-col">
            {CHAPTERS.map((c, i) => (
              <li
                key={c.title}
                data-i={i}
                ref={(el) => {
                  refs.current[i] = el
                }}
                className="border-t border-line py-10 lg:flex lg:min-h-[60vh] lg:flex-col lg:justify-center"
              >
                <div className="relative mb-6 aspect-[4/3] overflow-hidden rounded-2xl bg-paper-2 lg:hidden">
                  <Media i={i} />
                </div>
                <p className={`font-label text-xs transition-colors ${active === i ? 'text-campus' : 'text-ink-muted'}`}>0{i + 1}</p>
                <h3 className={`mt-3 text-3xl font-semibold tracking-tight transition-colors sm:text-4xl ${active === i ? 'text-ink' : 'lg:text-ink-muted'}`}>{c.title}</h3>
                <p className="mt-3 max-w-sm text-lg text-ink-muted">{c.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
