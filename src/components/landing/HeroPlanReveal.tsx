'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { motion, useMotionTemplate, useReducedMotion, useTransform, animate, useMotionValue } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import FloorPlan from './FloorPlan'
import LandingSearch from './LandingSearch'
import RevealLines, { Em } from './RevealLines'
import { PHOTOS } from './content'
import { useListPropertyAction } from './useListPropertyAction'

// Desktop: the hero pins while the floor plan resolves into the real room on scroll.
// Mobile and reduced motion: the reveal plays once after the plan has drawn.
export default function HeroPlanReveal() {
  const sectionRef = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const listProperty = useListPropertyAction()
  const [pinned, setPinned] = useState(false)

  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)')
    const update = () => setPinned(query.matches && !reduce)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [reduce])

  // Progress of the pinned section: 0 when its top meets the viewport top, 1 when its bottom meets the viewport bottom.
  const scrollYProgress = useMotionValue(0)
  useEffect(() => {
    if (!pinned) return
    const update = () => {
      const el = sectionRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const range = rect.height - window.innerHeight
      scrollYProgress.set(range > 0 ? Math.min(1, Math.max(0, -rect.top / range)) : 0)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [pinned, scrollYProgress])
  const scrollReveal = useTransform(scrollYProgress, [0.08, 0.7], [0, 100], { clamp: true })
  const autoReveal = useMotionValue(reduce ? 100 : 0)

  useEffect(() => {
    if (pinned || reduce) return
    const controls = animate(autoReveal, 100, { delay: 2.2, duration: 1.6, ease: [0.65, 0, 0.35, 1] })
    return () => controls.stop()
  }, [pinned, reduce, autoReveal])

  const reveal = pinned ? scrollReveal : autoReveal
  const hidden = useTransform(reveal, (v) => 100 - v)
  const clip = useMotionTemplate`inset(${hidden}% 0% 0% 0%)`
  const planOpacity = useTransform(reveal, [0, 70, 100], [1, 0.35, 0])
  const hintOpacity = useTransform(reveal, [0, 15], [1, 0])

  return (
    <section ref={sectionRef} className="relative lg:h-[190vh]">
      <div className="lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)]">
        <div className="mx-auto grid h-full max-w-[1440px] grid-cols-1 gap-y-10 px-4 pb-14 pt-24 sm:pt-28 sm:px-6 lg:grid-cols-12 lg:gap-x-10 lg:px-10 lg:pb-10 lg:pt-10">
          <div className="flex min-w-0 flex-col justify-end lg:col-span-5 lg:pb-4">
            <RevealLines
              as="h1"
              immediate
              delay={0.15}
              className="font-display text-[clamp(3.1rem,6.6vw,7rem)] font-medium leading-[0.92] tracking-[-0.045em] text-ink"
              lines={['Find your space', <span key="em">
                <Em>before</Em> you
              </span>, 'arrive.']}
            />
            <p className="mt-5 max-w-md text-base leading-7 text-ink-muted sm:text-lg">
              Real rooms near your school, with every fee listed and a look inside before you spend on transport.
            </p>
            <div className="mt-6 max-w-lg lg:mt-8">
              <LandingSearch />
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium">
              <Link href="/listings" className="inline-flex items-center gap-1.5 text-campus underline decoration-1 underline-offset-4 hover:decoration-2">
                Find rooms near school <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link href={listProperty.href} onClick={listProperty.handleClick} className="text-ink underline decoration-line decoration-1 underline-offset-4 hover:decoration-ink">
                List student housing
              </Link>
            </div>
          </div>

          <figure className="flex min-h-0 min-w-0 flex-col lg:col-span-7">
            <div className="relative aspect-[3/2] w-full overflow-hidden sm:aspect-[4/3] border border-line bg-paper-2 lg:aspect-auto lg:flex-1">
              <motion.div style={{ opacity: planOpacity }} className="absolute inset-0 flex items-center justify-center p-4 text-ink sm:p-8">
                <FloorPlan className="h-full w-full max-w-[760px]" />
              </motion.div>
              <motion.div style={{ clipPath: clip }} className="photo-grain absolute inset-0">
                <Image
                  src={PHOTOS.bedroom}
                  alt="A furnished self-contain bedroom with a bed, curtains and a window"
                  fill
                  priority
                  sizes="(min-width: 1024px) 58vw, 100vw"
                  className="object-cover"
                />
              </motion.div>
              {pinned && (
                <motion.p
                  style={{ opacity: hintOpacity }}
                  className="absolute bottom-4 right-4 font-label text-[10px] uppercase tracking-[0.1em] text-ink-muted"
                >
                  Scroll to see the real room ↓
                </motion.p>
              )}
            </div>
            <figcaption className="mt-3 flex flex-wrap justify-between gap-2 font-label text-[11px] uppercase tracking-[0.08em] text-ink-muted">
              <span>
                <span className="text-ink">[Sample]</span> Self-contain · Akoka · 6 min walk to Gate 2
              </span>
              <span>Plan → Photo</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}
