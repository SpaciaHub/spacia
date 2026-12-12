'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Search } from 'lucide-react'
import SpaciaLogo from '@/components/brand/SpaciaLogo'
import ThemeToggle from '@/components/theme/ThemeToggle'
import { CommandPalette } from '@/components/landing-variants/subfinal/SfHeader'
import ListPropertyLink from '@/components/landing-variants/shared/ListPropertyLink'
import { useAuth } from '@/context/AuthContext'

// The homepage header, adapted for the app: real page links instead of section anchors.
export default function ListingsHeader() {
  const { user, loading, logout } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [menu, setMenu] = useState(false)
  const [palette, setPalette] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => setMenu(false), [pathname])

  const links: [string, string][] = [
    ['/listings', 'Rooms'],
    ['/schools', 'Schools'],
    ...(user
      ? ([
          ...(user.role === 'student' ? [['/dashboard/saved', 'Saved']] : [['/dashboard/listings', 'My listings']]),
          ['/dashboard/viewings', 'Viewings'],
          ['/messages', 'Messages'],
        ] as [string, string][])
      : []),
  ]

  const isActive = (href: string) => pathname === href || (href === '/listings' && pathname.startsWith('/listings/'))

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-[68px] lg:px-10">
          <div className="flex items-center gap-8">
            <SpaciaLogo size="sm" tone="editorial" />
            <nav aria-label="Main" className="hidden items-center gap-5 lg:flex">
              {links.map(([href, label]) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive(href) ? 'page' : undefined}
                  className={`font-label text-[11px] uppercase tracking-[0.12em] transition-colors ${isActive(href) ? 'text-ink' : 'text-ink-muted hover:text-ink'}`}
                >
                  {isActive(href) ? <span className="text-[var(--mo-signal)]">●</span> : null} {label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button type="button" onClick={() => setPalette(true)} className="hidden items-center gap-3 rounded-full border border-line py-2 pl-4 pr-2 text-sm text-ink-muted transition-colors hover:text-ink md:inline-flex">
              <Search className="h-4 w-4" aria-hidden="true" /> Search a school
              <kbd className="rounded-full bg-paper-2 px-2 py-0.5 font-label text-[11px] text-ink">⌘K</kbd>
            </button>
            <div className="hidden items-center gap-3 md:flex">
              <ThemeToggle compact variant="editorial" />
              {!loading && !user && (
                <>
                  <Link href="/login" className="text-sm font-medium text-ink hover:text-[var(--mo-signal)]">Log in</Link>
                  <Link href="/signup" className="rounded-full bg-[var(--mo-signal)] px-4 py-2 text-sm font-semibold text-[var(--mo-on-signal)] hover:opacity-90">Get started</Link>
                </>
              )}
              {!loading && user && (
                <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-full border border-line py-1 pl-1 pr-4 text-sm font-medium text-ink hover:border-ink">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--mo-signal)] text-xs font-bold text-[var(--mo-on-signal)]">
                    {user.full_name?.[0]?.toUpperCase() ?? 'S'}
                  </span>
                  Dashboard
                </Link>
              )}
            </div>
            <button type="button" onClick={() => setPalette(true)} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink md:hidden" aria-label="Search">
              <Search className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setMenu(true)} className="rounded-full border border-line px-4 py-2 font-label text-[11px] uppercase tracking-[0.12em] text-ink lg:hidden" aria-expanded={menu}>
              [Menu]
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.nav
            aria-label="Menu"
            className="fixed inset-0 z-[80] flex flex-col bg-paper px-5 pb-8 pt-5 text-ink sm:px-8"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
          >
            <div className="flex items-center justify-between">
              <SpaciaLogo size="sm" tone="editorial" />
              <button type="button" onClick={() => setMenu(false)} className="font-label text-[11px] uppercase tracking-[0.12em]">[X] Close</button>
            </div>
            <ul className="mt-12 flex flex-col gap-1">
              {[...links, ...(user ? [['/dashboard', 'Dashboard'] as [string, string]] : [])].map(([href, label], i) => (
                <li key={href}>
                  <Link href={href} onClick={() => setMenu(false)} className="flex items-baseline gap-4 py-2 font-display text-5xl font-semibold tracking-[-0.04em]">
                    <span className="font-label text-xs font-normal tracking-normal text-[var(--mo-signal)]">[{String(i + 1).padStart(2, '0')}]</span>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-line pt-6">
              <ListPropertyLink onNavigate={() => setMenu(false)} className="font-label text-xs uppercase tracking-[0.12em] text-ink-muted">[List a property]</ListPropertyLink>
              <div className="ml-auto flex items-center gap-3">
                <ThemeToggle compact variant="editorial" />
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      logout()
                      setMenu(false)
                      router.push('/')
                    }}
                    className="font-label text-xs uppercase tracking-[0.12em] text-ink-muted hover:text-ink"
                  >
                    [Log out]
                  </button>
                ) : (
                  <>
                    <Link href="/login" className="text-sm font-medium">Log in</Link>
                    <Link href="/signup" className="rounded-full bg-[var(--mo-signal)] px-4 py-2 text-sm font-semibold text-[var(--mo-on-signal)]">Get started</Link>
                  </>
                )}
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </>
  )
}
