'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Search, MessageSquare, LayoutDashboard, LogOut, ChevronDown, Bookmark, CalendarDays, Home, Bot, KeyRound, Landmark } from 'lucide-react'
import { useState } from 'react'
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import ThemeToggle from '@/components/theme/ThemeToggle'
import SpaciaLogo from '@/components/brand/SpaciaLogo'

export default function Navbar() {
  const { user, logout } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)

  // The listings pages bring their own header in the homepage's style.
  const ownHeader = pathname === '/listings' || pathname.startsWith('/listings/')

  function handleLogout() {
    logout()
    router.push('/')
  }

  const mobileItems = user
    ? [
        { href: '/listings', label: 'Browse', icon: Search },
        { href: '/copilot', label: 'Copilot', icon: Bot },
        ...(user.role === 'student'
          ? [{ href: '/dashboard/saved', label: 'Saved', icon: Bookmark }]
          : [{ href: '/dashboard/listings', label: 'Listings', icon: Home }]),
        { href: '/messages', label: 'Messages', icon: MessageSquare },
        { href: '/dashboard/viewings', label: 'Viewings', icon: CalendarDays },
        { href: '/dashboard', label: 'Dash', icon: LayoutDashboard },
      ]
    : [
        { href: '/', label: 'Home', icon: Home },
        { href: '/listings', label: 'Browse', icon: Search },
        { href: '/copilot', label: 'Copilot', icon: Bot },
      ]

  function isActive(href: string) {
    if (href === '/') return pathname === '/'
    if (href === '/dashboard') return pathname === '/dashboard'
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  if (ownHeader) return null

  return (
    <>
    <motion.nav
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="bg-zinc-900 border-b border-zinc-800 px-4 sm:px-6 py-4 flex items-center justify-between sticky top-0 z-50"
    >
      <SpaciaLogo size="sm" />

      <div className="hidden md:flex items-center gap-6">
        <Link href="/listings" className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors">
          <Search className="w-4 h-4" />
          Browse
        </Link>
        <Link href="/copilot" className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors">
          <Bot className="w-4 h-4" />
          Copilot
        </Link>
        {user && (
          <>
            <Link href="/messages" className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors">
              <MessageSquare className="w-4 h-4" />
              Messages
            </Link>
            {user.role === 'student' && (
              <Link href="/dashboard/saved" className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors">
                <Bookmark className="w-4 h-4" />
                Saved
              </Link>
            )}
            {user.role !== 'admin' && (
              <Link href="/dashboard/secured" className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors">
                <KeyRound className="w-4 h-4" />
                Secured
              </Link>
            )}
            <Link href="/dashboard/viewings" className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-white transition-colors">
              <CalendarDays className="w-4 h-4" />
              Viewings
            </Link>
          </>
        )}
      </div>

      <div className="flex items-center gap-3">
        <ThemeToggle compact />
        {user ? (
          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-sm text-white hover:bg-zinc-700 transition-colors"
            >
              <div className="w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center text-xs font-bold">
                {user.full_name?.[0]?.toUpperCase()}
              </div>
              <span className="hidden sm:block max-w-[120px] truncate">{user.full_name?.split(' ')[0]}</span>
              <span className={`hidden sm:block text-xs font-medium px-1.5 py-0.5 rounded-md ${
                user.role === 'landlord' || user.role === 'agent' ? 'bg-amber-500/20 text-amber-400' :
                user.role === 'admin' ? 'bg-red-500/20 text-red-400' :
                'bg-indigo-500/20 text-indigo-400'
              }`}>
                {user.role === 'agent' ? 'Agent' : user.role === 'landlord' ? 'Landlord' : user.role === 'admin' ? 'Admin' : 'Student'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            </button>

            <AnimatePresence>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -8 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="absolute right-0 mt-2 w-48 bg-zinc-900 border border-zinc-700 rounded-xl shadow-xl z-20 overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-zinc-800">
                    <p className="text-sm font-medium text-white truncate">{user.full_name}</p>
                    <p className="text-xs text-zinc-500 truncate">{user.email}</p>
                  </div>
                  <Link
                    href="/listings"
                    onClick={() => setMenuOpen(false)}
                    className="flex md:hidden items-center gap-2 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                  >
                    <Search className="w-4 h-4" />
                    Browse listings
                  </Link>
                  <Link
                    href="/messages"
                    onClick={() => setMenuOpen(false)}
                    className="flex md:hidden items-center gap-2 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Messages
                  </Link>
                  <Link
                    href="/copilot"
                    onClick={() => setMenuOpen(false)}
                    className="flex md:hidden items-center gap-2 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                  >
                    <Bot className="w-4 h-4" />
                    Housing Copilot
                  </Link>
                  <Link
                    href="/dashboard/viewings"
                    onClick={() => setMenuOpen(false)}
                    className="flex md:hidden items-center gap-2 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                  >
                    <CalendarDays className="w-4 h-4" />
                    Viewings
                  </Link>
                  {(user.role === 'landlord' || user.role === 'agent') && (
                    <Link
                      href="/dashboard/listings"
                      onClick={() => setMenuOpen(false)}
                      className="flex md:hidden items-center gap-2 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                    >
                      <Home className="w-4 h-4" />
                      My listings
                    </Link>
                  )}
                  {(user.role === 'landlord' || user.role === 'agent') && (
                    <Link
                      href="/dashboard/payout"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                    >
                      <Landmark className="w-4 h-4" />
                      Payout account
                    </Link>
                  )}
                  <Link
                    href="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="hidden md:flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Dashboard
                  </Link>
                  {user.role === 'student' && (
                    <Link
                      href="/dashboard/saved"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                    >
                      <Bookmark className="w-4 h-4" />
                      Saved listings
                    </Link>
                  )}
                  {user.role !== 'admin' && (
                    <Link
                      href="/dashboard/secured"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                    >
                      <KeyRound className="w-4 h-4" />
                      Secured
                    </Link>
                  )}
                  {user.role === 'admin' && (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                    >
                      Admin panel
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-400 hover:bg-zinc-800 transition-colors border-t border-zinc-800"
                  >
                    <LogOut className="w-4 h-4" />
                    Log out
                  </button>
                </motion.div>
              </>
            )}
            </AnimatePresence>
          </div>
        ) : (
          <>
            <Link href="/login" className="text-sm text-zinc-400 hover:text-white transition-colors">Log in</Link>
            <Link href="/signup" className="bg-indigo-600 text-white px-3 sm:px-4 py-2 rounded-lg text-sm hover:bg-indigo-500 transition-colors">
              Sign up
            </Link>
          </>
        )}
      </div>
    </motion.nav>
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-zinc-800 bg-zinc-950/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur md:hidden">
      <LayoutGroup id="bottom-nav">
        <div className={`mx-auto grid max-w-md ${mobileItems.length === 6 ? 'grid-cols-6' : mobileItems.length === 5 ? 'grid-cols-5' : mobileItems.length === 3 ? 'grid-cols-3' : 'grid-cols-2'} gap-1`}>
          {mobileItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[11px] font-medium transition-colors ${
                  active ? 'text-indigo-300' : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="bottom-nav-bg"
                    className="absolute inset-0 rounded-xl bg-indigo-600/15"
                    transition={{ type: 'spring', stiffness: 400, damping: 36 }}
                  />
                )}
                <Icon className="relative h-5 w-5 shrink-0" />
                <span className="relative w-full truncate text-center">{item.label}</span>
              </Link>
            )
          })}
        </div>
      </LayoutGroup>
    </nav>
    </>
  )
}
