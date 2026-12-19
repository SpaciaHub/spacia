'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Search } from 'lucide-react'
import SpaciaLogo from '@/components/brand/SpaciaLogo'
import AlertBell from '@/components/AlertBell'
import ThemeToggle from '@/components/theme/ThemeToggle'
import { CommandPalette } from '@/components/landing-variants/subfinal/SfHeader'
import ListPropertyLink from '@/components/landing-variants/shared/ListPropertyLink'
import { useAuth } from '@/context/AuthContext'

type NavLink = [href: string, label: string]

function roleLabel(role?: string) {
  if (role === 'agent') return 'Agent'
  if (role === 'landlord') return 'Landlord'
  if (role === 'admin') return 'Admin'
  return 'Student'
}

// The homepage header for every app page: page links in mono, ⌘K search, theme toggle and an account menu.
export default function AppHeader() {
  const { user, loading, logout } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [menu, setMenu] = useState(false)
  const [account, setAccount] = useState(false)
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

  useEffect(() => {
    setMenu(false)
    setAccount(false)
  }, [pathname])

  const lister = user?.role === 'landlord' || user?.role === 'agent'
  // Pages with their own section row skip those links here. The map dashboard has no row, so it keeps them.
  const hasSectionNav = ['/dashboard/listings', '/dashboard/saved', '/dashboard/secured', '/dashboard/viewings', '/messages'].includes(pathname)
  const links: NavLink[] = [
    ['/listings', 'Rooms'],
    ['/schools', 'Schools'],
    ['/copilot', 'Copilot'],
    ...(user
      ? ([
          ...(user.role === 'student' ? [['/dashboard/saved', 'Saved']] : lister ? [['/dashboard/listings', 'My listings']] : []),
          ['/dashboard/viewings', 'Viewings'],
          ['/messages', 'Messages'],
        ] as NavLink[])
      : []),
  ]

  const accountLinks: NavLink[] = user
    ? [
        ...(user.role === 'admin' ? ([['/admin', 'Admin']] as NavLink[]) : []),
        ['/dashboard', 'Dashboard'],
        ...(user.role === 'student' ? ([['/dashboard/saved', 'Saved rooms'], ['/dashboard/alerts', 'Room alerts']] as NavLink[]) : []),
        ...(user.role !== 'admin' ? ([['/dashboard/secured', 'Secured spaces']] as NavLink[]) : []),
        ...(lister
          ? ([
              ['/dashboard/listings', 'My listings'],
              ['/dashboard/demand', 'Student demand'],
              ['/dashboard/verify', 'Verification'],
              ['/dashboard/payout', 'Payout account'],
            ] as NavLink[])
          : []),
      ]
    : []

  const isActive = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(`${href}/`))

  function handleLogout() {
    logout()
    setMenu(false)
    setAccount(false)
    router.push('/')
  }

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-6 lg:h-[68px] lg:px-10">
          <div className="flex items-center gap-8">
            <SpaciaLogo size="sm" tone="editorial" />
            <nav aria-label="Main" className="hidden items-center gap-5 xl:flex">
              {links.filter(([href]) => !hasSectionNav || (!href.startsWith('/dashboard/') && href !== '/messages')).map(([href, label]) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive(href) ? 'page' : undefined}
                  className={`font-label text-[11px] uppercase tracking-[0.12em] transition-colors ${isActive(href) ? 'text-ink' : 'text-ink-muted hover:text-ink'}`}
                >
                  {isActive(href) && <span className="text-[var(--mo-signal)]">● </span>}
                  {label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-1 sm:gap-3">
            <AlertBell />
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
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setAccount((v) => !v)}
                    aria-expanded={account}
                    aria-haspopup="menu"
                    className="inline-flex items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 text-sm font-medium text-ink transition-colors hover:border-ink"
                  >
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--mo-signal)] text-xs font-bold text-[var(--mo-on-signal)]">
                      {user.full_name?.[0]?.toUpperCase() ?? 'S'}
                    </span>
                    <span className="hidden max-w-[90px] truncate lg:block">{user.full_name?.split(' ')[0]}</span>
                    <ChevronDown className={`h-3.5 w-3.5 text-ink-muted transition-transform ${account ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                  <AnimatePresence>
                    {account && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setAccount(false)} aria-hidden="true" />
                        <motion.div
                          role="menu"
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18 }}
                          className="absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-[16px] border border-line bg-paper shadow-[0_24px_50px_-24px_rgb(0_0_0/0.6)]"
                        >
                          <div className="border-b border-line px-4 py-3">
                            <p className="truncate text-sm font-semibold text-ink">{user.full_name}</p>
                            <p className="truncate font-label text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                              <span className="text-[var(--mo-signal)]">●</span> {roleLabel(user.role)} · {user.email}
                            </p>
                          </div>
                          <ul className="py-1">
                            {accountLinks.map(([href, label]) => (
                              <li key={href}>
                                <Link role="menuitem" href={href} className={`flex items-center justify-between px-4 py-2.5 text-sm transition-colors hover:bg-paper-2 ${isActive(href) ? 'text-[var(--mo-signal)]' : 'text-ink'}`}>
                                  {label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                          <button role="menuitem" type="button" onClick={handleLogout} className="w-full border-t border-line px-4 py-3 text-left font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted hover:bg-paper-2 hover:text-ink">
                            [Log out]
                          </button>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
            <button type="button" onClick={() => setPalette(true)} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink md:hidden" aria-label="Search">
              <Search className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setMenu(true)} className="rounded-full border border-line px-4 py-2 font-label text-[11px] uppercase tracking-[0.12em] text-ink xl:hidden" aria-expanded={menu}>
              [Menu]
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.nav
            aria-label="Menu"
            className="fixed inset-0 z-[80] flex flex-col overflow-y-auto bg-paper px-5 pb-8 pt-5 text-ink sm:px-8"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
          >
            <div className="flex items-center justify-between">
              <SpaciaLogo size="sm" tone="editorial" />
              <button type="button" onClick={() => setMenu(false)} className="font-label text-[11px] uppercase tracking-[0.12em]">[X] Close</button>
            </div>
            <ul className="mt-10 flex flex-col gap-1">
              {links.map(([href, label], i) => (
                <li key={href}>
                  <Link href={href} onClick={() => setMenu(false)} className={`flex items-baseline gap-4 py-1.5 font-display text-[2.6rem] font-semibold leading-tight tracking-[-0.04em] ${isActive(href) ? 'text-[var(--mo-signal)]' : ''}`}>
                    <span className="font-label text-xs font-normal tracking-normal text-[var(--mo-signal)]">[{String(i + 1).padStart(2, '0')}]</span>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
            {accountLinks.length > 0 && (
              <ul className="mt-8 grid grid-cols-2 gap-x-4 border-t border-line pt-5">
                {accountLinks.filter(([href]) => !links.some(([url]) => url === href)).map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} onClick={() => setMenu(false)} className="block py-2 font-label text-xs uppercase tracking-[0.12em] text-ink-muted hover:text-ink">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-line pt-6">
              {(!user || user.role !== 'student') && (
                <ListPropertyLink onNavigate={() => setMenu(false)} className="font-label text-xs uppercase tracking-[0.12em] text-ink-muted">[List a property]</ListPropertyLink>
              )}
              <div className="ml-auto flex items-center gap-3">
                <ThemeToggle compact variant="editorial" />
                {user ? (
                  <button type="button" onClick={handleLogout} className="font-label text-xs uppercase tracking-[0.12em] text-ink-muted hover:text-ink">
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
