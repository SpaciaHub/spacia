'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import ThemeToggle from '@/components/theme/ThemeToggle'
import SpaciaLogo from '@/components/brand/SpaciaLogo'
import LagosClock from './LagosClock'
import { useListPropertyAction } from './useListPropertyAction'

const linkClass =
  'group inline-flex items-baseline gap-1.5 font-label text-[11px] uppercase tracking-[0.08em] text-ink transition-colors hover:text-campus focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus'

export default function LandingHeader() {
  const { user, loading } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const listProperty = useListPropertyAction(() => setMenuOpen(false))

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-paper/90 text-ink backdrop-blur-md">
      <div className="mx-auto grid h-14 max-w-[1440px] grid-cols-[auto_1fr_auto] items-center gap-4 px-4 sm:px-6 lg:grid-cols-[1fr_auto_1fr] lg:px-10">
        <SpaciaLogo size="sm" tone="editorial" />

        <nav aria-label="Main" className="hidden items-center gap-6 whitespace-nowrap lg:flex xl:gap-8">
          <Link href="/listings" className={linkClass}>
            <span className="text-ink-muted">[01]</span> Find rooms
          </Link>
          <Link href="/schools" className={linkClass}>
            <span className="text-ink-muted">[02]</span> School guides
          </Link>
          <Link href={listProperty.href} onClick={listProperty.handleClick} className={linkClass}>
            <span className="text-ink-muted">[03]</span> List property
          </Link>
        </nav>

        <div className="flex min-w-0 items-center justify-end gap-3 xl:gap-4">
          {/* Full clock where there is room; hidden on lg where the nav needs the space */}
          <span className="hidden whitespace-nowrap sm:inline lg:hidden 2xl:inline">
            <LagosClock />
          </span>
          <span className="whitespace-nowrap sm:hidden xl:inline 2xl:hidden">
            <LagosClock compact />
          </span>
          <span className="hidden lg:inline-flex">
            <ThemeToggle compact variant="editorial" />
          </span>
          {!loading && (
            <div className="hidden shrink-0 items-center gap-3 whitespace-nowrap lg:flex">
              {user ? (
                <Link href="/dashboard" className="rounded-full border border-ink px-4 py-1.5 text-sm font-medium transition-colors hover:bg-ink hover:text-paper">
                  Dashboard
                </Link>
              ) : (
                <>
                  <Link href="/login" className="text-sm font-medium hover:text-campus">
                    Log in
                  </Link>
                  <Link href="/signup" className="rounded-full bg-campus-fill px-4 py-1.5 text-sm font-medium text-on-campus transition-opacity hover:opacity-90">
                    Get started
                  </Link>
                </>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line lg:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-0 bottom-0 top-14 flex flex-col justify-between bg-paper px-6 pb-10 pt-8 lg:hidden"
          >
            <nav aria-label="Mobile" className="flex flex-col">
              {[
                { href: '/listings', label: 'Find rooms', index: '01' },
                { href: '/schools', label: 'School guides', index: '02' },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-baseline gap-4 border-b border-line py-4"
                >
                  <span className="font-label text-[11px] text-ink-muted">{item.index}</span>
                  <span className="font-editorial text-5xl italic">{item.label}</span>
                </Link>
              ))}
              <Link href={listProperty.href} onClick={listProperty.handleClick} className="flex items-baseline gap-4 border-b border-line py-4">
                <span className="font-label text-[11px] text-ink-muted">03</span>
                <span className="font-editorial text-5xl italic">List property</span>
              </Link>
            </nav>
            <div className="flex items-center justify-between gap-4">
              <ThemeToggle compact variant="editorial" />
              {!loading &&
                (user ? (
                  <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="rounded-full border border-ink px-5 py-2.5 text-sm font-medium">
                    Dashboard
                  </Link>
                ) : (
                  <div className="flex items-center gap-3">
                    <Link href="/login" onClick={() => setMenuOpen(false)} className="px-2 py-2.5 text-sm font-medium">
                      Log in
                    </Link>
                    <Link href="/signup" onClick={() => setMenuOpen(false)} className="rounded-full bg-campus-fill px-5 py-2.5 text-sm font-medium text-on-campus">
                      Get started
                    </Link>
                  </div>
                ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
