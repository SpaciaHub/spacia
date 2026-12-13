'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import './smooth-scroll.css'

// One Lenis instance for the page. Wheel and trackpad scrolling glide instead of jumping in steps;
// touch scrolling on phones stays native (that already feels right and costs nothing).
// Nested scrollers (menus, modals, filter drawers) keep scrolling on their own.
let active: Lenis | null = null

export function getLenis() {
  return active
}

export default function SmoothScroll() {
  const pathname = usePathname()

  useEffect(() => {
    if (active) return
    // Lenis honours "reduce motion" itself (scroll then tracks the wheel 1:1).
    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.12,
      smoothWheel: true,
      anchors: { offset: -72 },
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
      prevent: (node) => node.closest?.('[data-lenis-prevent]') != null,
    })
    active = lenis

    // When a modal locks the page (overflow hidden on <html> or <body>), pause the glide so the page behind stays put.
    const locked = () => {
      const h = getComputedStyle(document.documentElement).overflowY
      const b = getComputedStyle(document.body).overflowY
      return h === 'hidden' || b === 'hidden'
    }
    const sync = () => (locked() ? lenis.stop() : lenis.start())
    const mo = new MutationObserver(sync)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] })
    mo.observe(document.body, { attributes: true, attributeFilter: ['style', 'class'] })

    return () => {
      mo.disconnect()
      lenis.destroy()
      if (active === lenis) active = null
    }
  }, [])

  // New page: re-measure its height. Next.js sets the scroll position itself; Lenis follows it.
  useEffect(() => {
    active?.resize()
  }, [pathname])

  return null
}
