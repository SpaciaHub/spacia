'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { LucideIcon } from 'lucide-react'
import {
  Bookmark,
  CalendarDays,
  ChevronRight,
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

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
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
    <div className="min-h-screen bg-zinc-950 text-white">
      <div className="border-b border-zinc-800 bg-zinc-950/95 lg:hidden">
        <div className="flex gap-2 overflow-x-auto px-4 py-3">
          {navItems.slice(0, 7).map((item) => {
            const Icon = item.icon
            const active = isActive(item)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cx(
                  'inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium transition-colors',
                  active
                    ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-200'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-white',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            )
          })}
        </div>
      </div>

      <div className="mx-auto flex max-w-[1480px] gap-0 lg:px-6">
        <aside className="sticky top-[73px] hidden h-[calc(100vh-73px)] w-72 shrink-0 border-r border-zinc-800 bg-zinc-950 py-6 pr-5 lg:block">
          <div className="mb-6 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
            <SpaciaLogo size="sm" />
            <div className="mt-4 flex items-center gap-3 border-t border-zinc-800 pt-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
                {user?.full_name?.[0]?.toUpperCase() || <UserCircle className="h-5 w-5" />}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{user?.full_name || 'Spacia user'}</p>
                <p className="truncate text-xs text-zinc-500">{roleLabel(user?.role)}</p>
              </div>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = isActive(item)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cx(
                    'group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950/30'
                      : 'text-zinc-400 hover:bg-zinc-900 hover:text-white',
                  )}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <ChevronRight className={cx('h-4 w-4 shrink-0 transition-opacity', active ? 'opacity-100' : 'opacity-0 group-hover:opacity-60')} />
                </Link>
              )
            })}
          </nav>

          <div className="mt-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
            <p className="text-xs font-semibold uppercase text-emerald-300">Trust layer</p>
            <p className="mt-2 text-sm leading-5 text-zinc-300">
              Keep listings fresh, proof-backed, and easy to inspect. That is the Spacia edge.
            </p>
          </div>
        </aside>

        <section className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          <div className="mb-6 flex flex-col gap-4 border-b border-zinc-800 pb-5 xl:flex-row xl:items-end xl:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase text-indigo-300">{eyebrow}</p>
                <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-zinc-500">
                  {roleLabel(user?.role)}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-normal text-white sm:text-3xl">{title}</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400">{description}</p>
            </div>
            <div className="flex flex-wrap gap-2">{actions}</div>
          </div>

          <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
            <Link href="/listings" className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 px-3 py-1.5 transition-colors hover:border-zinc-700 hover:text-white">
              <Search className="h-3.5 w-3.5" />
              Browse marketplace
            </Link>
            <Link href="/messages" className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 px-3 py-1.5 transition-colors hover:border-zinc-700 hover:text-white">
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
