'use client'

import { useEffect, useRef, useState } from 'react'
import { useTheme } from '@/context/ThemeContext'
import {
  motion,
  useMotionValue,
  useSpring,
  useScroll,
  useTransform,
  useMotionTemplate,
  useReducedMotion,
} from 'framer-motion'

/* Scroll-into-view reveal — works on touch (mobile) and desktop. */
export function Reveal({
  children,
  className = '',
  y = 28,
  x = 0,
  delay = 0,
  once = true,
  amount = 0.2,
}: {
  children: React.ReactNode
  className?: string
  y?: number
  x?: number
  delay?: number
  once?: boolean
  amount?: number
}) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y, x }}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once, amount }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

/* Scroll-linked vertical parallax — drifts as the element passes through the viewport. */
export function Parallax({
  children,
  className = '',
  distance = 60,
}: {
  children: React.ReactNode
  className?: string
  distance?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [distance, -distance])
  return (
    <motion.div ref={ref} style={{ y: reduce ? 0 : y }} className={className}>
      {children}
    </motion.div>
  )
}

/* Thin progress bar that fills as the page scrolls. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.3 })
  return (
    <motion.div
      style={{ scaleX }}
      className="fixed left-0 top-0 z-[70] h-[3px] w-full origin-left bg-gradient-to-r from-indigo-500 via-violet-400 to-emerald-400"
    />
  )
}

/* Wraps content with a soft glow that tracks the cursor. */
export function Spotlight({
  children,
  className = '',
  color = 'rgba(99,102,241,0.16)',
  size = 520,
}: {
  children: React.ReactNode
  className?: string
  color?: string
  size?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const mx = useMotionValue(-9999)
  const my = useMotionValue(-9999)
  const reduce = useReducedMotion()

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduce) return
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    mx.set(e.clientX - r.left)
    my.set(e.clientY - r.top)
  }
  function onLeave() {
    mx.set(-9999)
    my.set(-9999)
  }

  const background = useMotionTemplate`radial-gradient(${size}px circle at ${mx}px ${my}px, ${color}, transparent 72%)`

  return (
    <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} className={`relative ${className}`}>
      <motion.div aria-hidden className="pointer-events-none absolute inset-0 z-0" style={{ background }} />
      <div className="relative z-10">{children}</div>
    </div>
  )
}

/* 3D tilt toward the cursor with a spring settle. */
export function TiltCard({
  children,
  className = '',
  max = 9,
}: {
  children: React.ReactNode
  className?: string
  max?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const srx = useSpring(rx, { stiffness: 220, damping: 18 })
  const sry = useSpring(ry, { stiffness: 220, damping: 18 })

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduce) return
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    ry.set(px * max * 2)
    rx.set(-py * max * 2)
  }
  function onLeave() {
    rx.set(0)
    ry.set(0)
  }

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{ rotateX: srx, rotateY: sry, transformPerspective: 1000 }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

/* Element drifts toward the cursor, springs back on leave. */
export function Magnetic({
  children,
  className = '',
  strength = 0.35,
}: {
  children: React.ReactNode
  className?: string
  strength?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 200, damping: 15 })
  const sy = useSpring(y, { stiffness: 200, damping: 15 })

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    if (reduce) return
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    x.set((e.clientX - (r.left + r.width / 2)) * strength)
    y.set((e.clientY - (r.top + r.height / 2)) * strength)
  }
  function onLeave() {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} style={{ x: sx, y: sy }} className={className}>
      {children}
    </motion.div>
  )
}

/* Animated gradient text — pass the text as children. */
export function GradientText({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const { theme } = useTheme()
  // Deep, saturated stops read on white; pale glowy stops pop on dark.
  const backgroundImage = theme === 'light'
    ? 'linear-gradient(90deg,#4f46e5,#7c3aed,#0d9488,#4f46e5)'
    : 'linear-gradient(90deg,#a5b4fc,#c4b5fd,#6ee7b7,#a5b4fc)'
  return (
    <motion.span
      className={`bg-clip-text text-transparent ${className}`}
      style={{ backgroundImage, backgroundSize: '200% auto', WebkitBackgroundClip: 'text' }}
      animate={{ backgroundPositionX: ['0%', '200%'] }}
      transition={{ duration: 6, ease: 'linear', repeat: Infinity }}
    >
      {children}
    </motion.span>
  )
}

/* Digit-roll counter — used where a value changes in place (e.g. a results
   count after a filter change) so it reads as "adjusting an instrument"
   rather than a hard cut. */
export function AnimatedNumber({ value, className = '' }: { value: number; className?: string }) {
  const reduce = useReducedMotion()
  const spring = useSpring(value, { stiffness: 140, damping: 22, mass: 0.6 })
  const [display, setDisplay] = useState(value)

  useEffect(() => {
    if (reduce) {
      setDisplay(value)
      return
    }
    spring.set(value)
  }, [value, spring, reduce])

  useEffect(() => {
    if (reduce) return
    const unsub = spring.on('change', (v) => setDisplay(Math.round(v)))
    return unsub
  }, [spring, reduce])

  return <span className={className}>{display}</span>
}
