'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import ThemeToggle from '@/components/theme/ThemeToggle'
import SpaciaLogo from '@/components/brand/SpaciaLogo'

export default function LandingNav() {
  const router = useRouter()
  const { user, loading } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const listPropertyHref = user ? '/dashboard/listings/new' : '/signup?role=landlord'

  function handleListPropertyClick(e: React.MouseEvent<HTMLAnchorElement>) {
    const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('token'))
    if (!user && !hasToken) return

    e.preventDefault()
    setMenuOpen(false)
    router.push('/dashboard/listings/new')
  }

  return (
    <nav className="fixed left-0 top-0 z-50 h-16 w-full border-b border-white/10 bg-zinc-950/85 font-main text-sm text-zinc-300 shadow-[0_1px_0_rgba(255,255,255,0.02)] backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Spacia home" className="shrink-0">
          <SpaciaLogo size="md" animate />
        </Link>

        <ul className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1 lg:flex">
          <li>
            <Link href="/listings" className="rounded-full px-4 py-2 text-zinc-200 transition-colors hover:bg-white/10 hover:text-white">
              Find rooms
            </Link>
          </li>
          <li>
            <Link href="/schools" className="rounded-full px-4 py-2 transition-colors hover:bg-white/10 hover:text-white">
              School guides
            </Link>
          </li>
          <li>
            <Link href={listPropertyHref} onClick={handleListPropertyClick} className="rounded-full px-4 py-2 transition-colors hover:bg-white/10 hover:text-white">
              List property
            </Link>
          </li>
        </ul>

        <ul className="hidden items-center gap-3 lg:flex">
          <li>
            <ThemeToggle compact />
          </li>
          {!loading && (
            user ? (
              <li>
                <Link href="/dashboard" className="rounded-xl border border-white/10 px-4 py-2 text-zinc-200 transition-colors hover:bg-white/10 hover:text-white">
                  Dashboard
                </Link>
              </li>
            ) : (
              <>
                <li>
                  <Link href="/login" className="px-3 py-2 transition-colors hover:text-white">
                    Log in
                  </Link>
                </li>
                <li>
                  <Link href="/signup" className="rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white transition-colors hover:bg-indigo-500">
                    Get started
                  </Link>
                </li>
              </>
            )
          )}
        </ul>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle compact />
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-zinc-200"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="border-t border-white/10 bg-zinc-950/98 px-4 py-4 text-zinc-300 shadow-2xl backdrop-blur-xl lg:hidden"
        >
          <div className="flex min-w-0 flex-col gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-2">
            <Link href="/listings" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 hover:bg-white/10 hover:text-white">
              Find rooms
            </Link>
            <Link href="/schools" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 hover:bg-white/10 hover:text-white">
              School guides
            </Link>
            <Link href={listPropertyHref} onClick={handleListPropertyClick} className="rounded-xl px-4 py-3 hover:bg-white/10 hover:text-white">
              List property
            </Link>
            {user ? (
              <Link href="/dashboard" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 hover:bg-white/10 hover:text-white">
                Dashboard
              </Link>
            ) : (
              <>
                <Link href="/login" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 hover:bg-white/10 hover:text-white">
                  Log in
                </Link>
                <Link href="/signup" onClick={() => setMenuOpen(false)} className="mt-2 rounded-xl bg-indigo-600 px-5 py-3 text-center font-semibold text-white">
                  Get started
                </Link>
              </>
            )}
          </div>
        </motion.div>
      )}
    </nav>
  )
}
