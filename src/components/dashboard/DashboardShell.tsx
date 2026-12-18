'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import './dashboard.css'

// Dashboard frame in the "Roofline home" style: the auth roofline runs across the top,
// the page title sits under it, and the sections are one ruled row of links. No sidebar, no cards.
// Props are unchanged, so every dashboard page keeps working as before.

interface DashboardShellProps {
  title: string
  description: React.ReactNode
  eyebrow?: string
  actions?: React.ReactNode
  children: React.ReactNode
}

interface DashboardNavItem {
  href: string
  label: string
  exact?: boolean
}

function roleLabel(role?: string) {
  if (role === 'agent') return 'Agent'
  if (role === 'landlord') return 'Landlord'
  if (role === 'student') return 'Student'
  if (role === 'admin') return 'Admin'
  return 'Dashboard'
}

// The dashboard's section links. Exported so the Map room home can show the same row.
export function DashboardNav({ className }: { className?: string }) {
  const pathname = usePathname()
  const { user } = useAuth()
  const isStudent = user?.role === 'student'
  const isAdmin = user?.role === 'admin'

  const navItems: DashboardNavItem[] = isAdmin
    ? [
        { href: '/admin', label: 'Admin home', exact: true },
        { href: '/admin/listings', label: 'Listings' },
        { href: '/admin/verifications', label: 'Verifications' },
      ]
    : [
        { href: '/dashboard', label: 'Overview', exact: true },
        ...(isStudent
          ? [
              { href: '/dashboard/saved', label: 'Saved' },
              { href: '/dashboard/secured', label: 'Secured' },
            ]
          : [
              { href: '/dashboard/listings', label: 'Listings' },
              { href: '/dashboard/listings/new', label: 'New listing', exact: true },
              { href: '/dashboard/verify', label: 'Verification' },
              { href: '/dashboard/payout', label: 'Payout' },
              { href: '/dashboard/secured', label: 'Secured' },
            ]),
        { href: '/dashboard/viewings', label: 'Viewings' },
        { href: '/messages', label: 'Messages' },
      ]

  function isActive(item: DashboardNavItem) {
    if (item.exact) return pathname === item.href
    if (item.href === '/dashboard/listings' && pathname === '/dashboard/listings/new') return false
    return pathname === item.href || pathname.startsWith(`${item.href}/`)
  }

  return (
    <nav aria-label="Dashboard" className={`db-nav no-scrollbar${className ? ` ${className}` : ''}`}>
      {navItems.map((item) => {
        const active = isActive(item)
        return (
          <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className={active ? 'on' : undefined}>
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}

export default function DashboardShell({ title, description, eyebrow, actions, children }: DashboardShellProps) {
  const { user } = useAuth()

  return (
    <div className="db">
      <div className="db-roof" aria-hidden="true">
        <svg className="d" viewBox="0 0 1440 140" preserveAspectRatio="none">
          <path d="M0 128H470L720 22L970 128" vectorEffect="non-scaling-stroke" />
        </svg>
        <svg className="m" viewBox="0 0 390 80" preserveAspectRatio="none">
          <path d="M0 70H70L200 12L330 70" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>

      <div className="db-wrap">
        <header className="db-head">
          <div className="db-head-text">
            <p className="db-eyebrow">
              {eyebrow || roleLabel(user?.role)}
              {user?.full_name ? <span> · {user.full_name}</span> : null}
            </p>
            <h1 className="db-title">{title}</h1>
            {description ? <p className="db-sub">{description}</p> : null}
          </div>
          {actions ? <div className="db-actions">{actions}</div> : null}
        </header>

        <DashboardNav />

        <div className="db-body">{children}</div>
      </div>
    </div>
  )
}
