'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useId } from 'react'
import { motion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import {
  Bookmark,
  CalendarDays,
  Home,
  KeyRound,
  Landmark,
  LayoutDashboard,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  UserCircle,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import SpaciaLogo from '@/components/brand/SpaciaLogo'
import LoupeSurface from '@/components/effects/LoupeSurface'

interface DashboardShellProps {
  title: string
  description: string
  eyebrow?: string
  actions?: React.ReactNode
  children: React.ReactNode
}

interface DashboardNavItem {
  href: string
  label: string
  icon: LucideIcon
  exact?: boolean
}

function roleLabel(role?: string) {
  if (role === 'agent') return 'Agent workspace'
  if (role === 'landlord') return 'Landlord workspace'
  if (role === 'student') return 'Student workspace'
  if (role === 'admin') return 'Admin workspace'
  return 'Workspace'
}

export default function DashboardShell({
  title,
  description,
  eyebrow = 'Spacia dashboard',
  actions,
  children,
}: DashboardShellProps) {
  const pathname = usePathname()
  const { user } = useAuth()
  const isStudent = user?.role === 'student'
  const isAdmin = user?.role === 'admin'
  const tabId = `dashboard-tab-${useId()}`

  const navItems: DashboardNavItem[] = isAdmin
    ? [
        { href: '/admin', label: 'Admin home', icon: LayoutDashboard, exact: true },
        { href: '/admin/listings', label: 'Listings', icon: Home },
        { href: '/admin/verifications', label: 'Verifications', icon: ShieldCheck },
      ]
    : [
        { href: '/dashboard', label: 'Overview', icon: LayoutDashboard, exact: true },
        ...(isStudent
          ? [
              { href: '/dashboard/saved', label: 'Saved rooms', icon: Bookmark },
              { href: '/dashboard/secured', label: 'Secured spaces', icon: KeyRound },
            ]
          : [
              { href: '/dashboard/listings', label: 'Listings', icon: Home },
              { href: '/dashboard/listings/new', label: 'New listing', icon: Plus, exact: true },
              { href: '/dashboard/verify', label: 'Verification', icon: ShieldCheck },
              { href: '/dashboard/payout', label: 'Payout account', icon: Landmark },
              { href: '/dashboard/secured', label: 'Secured spaces', icon: KeyRound },
            ]),
        { href: '/dashboard/viewings', label: 'Viewings', icon: CalendarDays },
        { href: '/messages', label: 'Messages', icon: MessageSquare },
      ]

  function isActive(item: DashboardNavItem) {
    if (item.exact) return pathname === item.href
    return pathname === item.href || pathname.startsWith(`${item.href}/`)
  }

  return (
    <div className="relative min-h-screen" style={{ color: 'var(--loupe-ink)' }}>
      <LoupeSurface />

      <div className="border-b lg:hidden" style={{ borderColor: 'var(--loupe-rail-border)', background: 'var(--loupe-rail-bg)' }}>
        <div className="flex gap-2 overflow-x-auto px-4 py-3">
          {navItems.slice(0, 7).map((item) => {
            const Icon = item.icon
            const active = isActive(item)
            return (
              <Link
                key={item.href}
                href={item.href}
                className="relative inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 font-mono text-[11px] font-medium uppercase tracking-wider transition-colors"
                style={
                  active
                    ? { borderColor: 'var(--loupe-stamp)', color: 'var(--loupe-stamp)' }
                    : { borderColor: 'var(--loupe-mount-border)', color: 'var(--loupe-ink-secondary)' }
                }
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            )
          })}
        </div>
      </div>

      <div className="relative mx-auto flex max-w-[1480px] gap-0 lg:px-6">
        <aside className="sticky top-[73px] hidden h-[calc(100vh-73px)] w-72 shrink-0 py-6 pr-5 lg:block">
          <div
            className="mb-6 rounded-md border p-4 backdrop-blur-xl"
            style={{ borderColor: 'var(--loupe-mount-border)', background: 'var(--loupe-mount-bg)' }}
          >
            <SpaciaLogo size="sm" />
            <div className="mt-4 flex items-center gap-3 border-t pt-4" style={{ borderColor: 'var(--loupe-mount-border)' }}>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-indigo-600 text-sm font-bold text-white">
                {user?.full_name?.[0]?.toUpperCase() || <UserCircle className="h-5 w-5" />}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold" style={{ color: 'var(--loupe-ink)' }}>{user?.full_name || 'Spacia user'}</p>
                <p className="truncate font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--loupe-ink-secondary)' }}>{roleLabel(user?.role)}</p>
              </div>
            </div>
          </div>

          {/* Paper tab rail — a fanned stack made of stacked bordered tabs
              with a shared-layout "lift" mark behind whichever is active. */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = isActive(item)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group relative flex items-center gap-3 rounded-r-md rounded-l-sm border-y border-r border-l-2 px-3 py-2.5 text-sm font-medium transition-colors"
                  style={
                    active
                      ? { borderColor: 'var(--loupe-mount-border)', borderLeftColor: 'var(--loupe-stamp)', color: 'var(--loupe-ink)' }
                      : { borderColor: 'transparent', color: 'var(--loupe-ink-secondary)' }
                  }
                >
                  {active && (
                    <motion.span
                      layoutId={tabId}
                      className="absolute inset-0 -z-10 rounded-r-md"
                      style={{ background: 'var(--loupe-mount-bg)', boxShadow: 'var(--loupe-mount-shadow)' }}
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              )
            })}
          </nav>

          <div
            className="mt-6 rounded-md border p-4"
            style={{ borderColor: 'color-mix(in srgb, var(--loupe-stamp) 30%, transparent)', background: 'color-mix(in srgb, var(--loupe-stamp) 8%, transparent)' }}
          >
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--loupe-stamp)' }}>Trust layer</p>
            <p className="mt-2 text-sm leading-5" style={{ color: 'var(--loupe-ink-secondary)' }}>
              Keep listings fresh, proof-backed, and easy to inspect. That is the Spacia edge.
            </p>
          </div>
        </aside>

        <section className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <div className="mb-6 flex flex-col gap-4 border-b pb-5 xl:flex-row xl:items-end xl:justify-between" style={{ borderColor: 'var(--loupe-mount-border)' }}>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: 'var(--loupe-stamp)' }}>{eyebrow}</p>
                <span
                  className="rounded-full px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider"
                  style={{ background: 'var(--loupe-mount-bg)', color: 'var(--loupe-ink-secondary)' }}
                >
                  {roleLabel(user?.role)}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-normal sm:text-3xl" style={{ color: 'var(--loupe-ink)' }}>{title}</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6" style={{ color: 'var(--loupe-ink-secondary)' }}>{description}</p>
            </div>
            <div className="flex flex-wrap gap-2">{actions}</div>
          </div>

          <div className="mb-5 flex flex-wrap items-center gap-2 text-xs" style={{ color: 'var(--loupe-ink-secondary)' }}>
            <Link
              href="/listings"
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 transition-colors hover:brightness-110"
              style={{ borderColor: 'var(--loupe-mount-border)' }}
            >
              <Search className="h-3.5 w-3.5" />
              Browse marketplace
            </Link>
            <Link
              href="/messages"
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 transition-colors hover:brightness-110"
              style={{ borderColor: 'var(--loupe-mount-border)' }}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Open messages
            </Link>
          </div>

          {children}
        </section>
      </div>
    </div>
  )
}
