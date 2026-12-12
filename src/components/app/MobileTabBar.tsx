'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bot, Bookmark, CalendarDays, Home, LayoutDashboard, MessageSquare, Search } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

// The app's bottom tabs on phones, in the homepage palette. The listing detail page has its own enquiry bar instead.
export default function MobileTabBar() {
  const { user } = useAuth()
  const pathname = usePathname()
  if (pathname.startsWith('/listings/')) return null

  const items = user
    ? [
        { href: '/listings', label: 'Rooms', icon: Search },
        ...(user.role === 'student'
          ? [{ href: '/dashboard/saved', label: 'Saved', icon: Bookmark }]
          : [{ href: '/dashboard/listings', label: 'Listings', icon: Home }]),
        { href: '/messages', label: 'Messages', icon: MessageSquare },
        { href: '/dashboard/viewings', label: 'Viewings', icon: CalendarDays },
        { href: '/dashboard', label: 'Dash', icon: LayoutDashboard },
      ]
    : [
        { href: '/', label: 'Home', icon: Home },
        { href: '/listings', label: 'Rooms', icon: Search },
        { href: '/copilot', label: 'Copilot', icon: Bot },
      ]

  const isActive = (href: string) => {
    if (href === '/' || href === '/dashboard') return pathname === href
    return pathname === href || pathname.startsWith(`${href}/`)
  }

  return (
    <nav aria-label="Tabs" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/90 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md md:hidden">
      <ul className="mx-auto flex max-w-md justify-around">
        {items.map(({ href, label, icon: Icon }) => {
          const active = isActive(href)
          return (
            <li key={href} className="min-w-0 flex-1">
              <Link href={href} aria-current={active ? 'page' : undefined} className={`flex flex-col items-center gap-1 py-1.5 transition-colors ${active ? 'text-[var(--mo-signal)]' : 'text-ink-muted hover:text-ink'}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="font-label text-[9px] uppercase tracking-[0.12em]">{label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
