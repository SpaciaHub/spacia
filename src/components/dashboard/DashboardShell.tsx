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
  ShieldCheck,
  UserCircle,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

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
    <div className="min-h-screen">
      <div className="border-b border-line lg:hidden">
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3">
          {navItems.slice(0, 7).map((item) => {
            const active = isActive(item)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'inline-flex shrink-0 items-center rounded-full border px-3.5 py-1.5 font-label text-[10px] uppercase tracking-[0.12em] transition-colors',
                  active ? 'border-[var(--mo-signal)] bg-[var(--mo-signal)] text-[var(--mo-on-signal)]' : 'border-line text-ink-muted hover:border-ink hover:text-ink',
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </div>
      </div>

      <div className="mx-auto flex max-w-[1600px] lg:px-10">
        <aside className="sticky top-[68px] hidden h-[calc(100vh-68px)] w-64 shrink-0 overflow-y-auto border-r border-line py-10 pr-8 lg:block">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--mo-signal)] text-sm font-bold text-[var(--mo-on-signal)]">
              {user?.full_name?.[0]?.toUpperCase() || <UserCircle className="h-5 w-5" />}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold tracking-[-0.01em] text-ink">{user?.full_name || 'Spacia user'}</p>
              <p className="truncate font-label text-[10px] uppercase tracking-[0.12em] text-ink-muted">{roleLabel(user?.role)}</p>
            </div>
          </div>

          <nav aria-label="Dashboard" className="mt-10">
            <ul className="border-t border-line">
              {navItems.map((item, index) => {
                const Icon = item.icon
                const active = isActive(item)
                return (
                  <li key={item.href} className="border-b border-line">
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={cx('group flex items-center gap-3 py-3 text-[15px] transition-colors', active ? 'text-ink' : 'text-ink-muted hover:text-ink')}
                    >
                      <span className={cx('w-6 font-label text-[10px]', active ? 'text-[var(--mo-signal)]' : 'text-ink-muted')}>{String(index + 1).padStart(2, '0')}</span>
                      <Icon className={cx('h-4 w-4 shrink-0', active ? 'text-[var(--mo-signal)]' : '')} aria-hidden="true" />
                      <span className={cx('truncate', active && 'font-semibold')}>{item.label}</span>
                      <ChevronRight className={cx('ml-auto h-4 w-4 shrink-0 transition-opacity', active ? 'text-[var(--mo-signal)] opacity-100' : 'opacity-0 group-hover:opacity-60')} aria-hidden="true" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          <p className="mt-10 font-hand text-2xl leading-tight text-[var(--mo-signal)] -rotate-2">fresh, proof-backed, easy to inspect.</p>
        </aside>

        <section className="min-w-0 flex-1 px-4 py-8 sm:px-6 lg:py-12 lg:pl-12 lg:pr-0">
          <div className="mb-10 flex flex-col gap-6 border-b border-line pb-8 xl:flex-row xl:items-end xl:justify-between">
            <div className="min-w-0">
              <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted">
                <span className="text-[var(--mo-signal)]">[●]</span> {eyebrow} · {roleLabel(user?.role)}
              </p>
              <h1 className="mt-4 text-[clamp(2.4rem,4.6vw,4.25rem)] font-semibold leading-[0.95] tracking-[-0.05em] text-ink">{title}</h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-ink-muted">{description}</p>
            </div>
            <div className="flex flex-wrap gap-2">{actions}</div>
          </div>

          {children}
        </section>
      </div>
    </div>
  )
}
