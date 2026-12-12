'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

// "Getting rooms ready": a 0–100 count, then the screen lifts. Once per visit, never with reduced motion.
export default function MoLoader() {
  const reduce = useReducedMotion()
  const [count, setCount] = useState(0)
  const [show, setShow] = useState(true)

  useEffect(() => {
    if (reduce || sessionStorage.getItem('mo-loaded')) {
      setShow(false)
      return
    }
    const start = performance.now()
    const D = 1100
    let raf = 0
    const step = (t: number) => {
      const p = Math.min((t - start) / D, 1)
      setCount(Math.round((1 - Math.pow(1 - p, 3)) * 100))
      if (p < 1) raf = requestAnimationFrame(step)
      else {
        sessionStorage.setItem('mo-loaded', '1')
        setTimeout(() => setShow(false), 150)
      }
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [reduce])

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          aria-hidden="true"
          className="fixed inset-0 z-[100] flex flex-col justify-between bg-paper px-5 py-6 text-ink sm:px-10"
          exit={{ clipPath: 'inset(0 0 100% 0)' }}
          initial={{ clipPath: 'inset(0 0 0% 0)' }}
          transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
        >
          <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted">[Spacia] Getting rooms ready</p>
          <div className="flex items-end justify-between">
            <span className="font-display text-[22vw] font-semibold leading-[0.8] tracking-[-0.06em] sm:text-[14vw]">{count}</span>
            <span className="mb-2 font-label text-[11px] uppercase tracking-[0.14em] text-[var(--mo-signal)]">/100</span>
          </div>
          <div className="h-px w-full bg-line">
            <div className="h-px bg-[var(--mo-signal)]" style={{ width: `${count}%` }} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
