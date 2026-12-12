'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'

// Appears after the hero, hides over the footer.
export default function StickyCta() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    function update() {
      const footer = document.querySelector('[data-landing-footer]')
      const pastHero = window.scrollY > window.innerHeight * 0.9
      const footerTop = footer?.getBoundingClientRect().top ?? Infinity
      setVisible(pastHero && footerTop > window.innerHeight - 40)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md sm:inset-x-auto sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:left-1/2 sm:-translate-x-1/2 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none"
        >
          <Link
            href="/listings"
            className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper shadow-[0_10px_30px_-10px_rgb(0_0_0/0.5)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus"
          >
            Find a room near your school
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
