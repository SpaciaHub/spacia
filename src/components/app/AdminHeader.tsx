'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import SpaciaLogo from '@/components/brand/SpaciaLogo'
import ThemeToggle from '@/components/theme/ThemeToggle'
import { useAuth } from '@/context/AuthContext'

const LINKS: [string, string][] = [
  ['/admin', 'Overview'],
  ['/admin/launch', 'Launch'],
  ['/admin/verifications', 'Verifications'],
  ['/admin/listings', 'Listings'],
  ['/admin/schools', 'Schools'],
  ['/admin/reports', 'Reports'],
  ['/admin/users', 'Users'],
]

// Admin pages had no header. This one matches the app header: logo, mono links, theme and log out.
export default function AdminHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const { logout } = useAuth()
  if (pathname === '/admin/login') return null

  const isActive = (href: string) => (href === '/admin' ? pathname === href : pathname.startsWith(href))

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-6 px-4 sm:px-6 lg:px-10">
        <div className="flex shrink-0 items-center gap-3">
          <SpaciaLogo size="sm" tone="editorial" href="/admin" />
          <span className="rounded-full border border-line px-2 py-0.5 font-label text-[10px] uppercase tracking-[0.14em] text-[var(--mo-signal)]">Admin</span>
        </div>
        <nav aria-label="Admin" className="no-scrollbar flex min-w-0 flex-1 gap-5 overflow-x-auto">
          {LINKS.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? 'page' : undefined}
              className={`shrink-0 font-label text-[11px] uppercase tracking-[0.12em] transition-colors ${isActive(href) ? 'text-ink' : 'text-ink-muted hover:text-ink'}`}
            >
              {isActive(href) && <span className="text-[var(--mo-signal)]">● </span>}
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-3">
          <ThemeToggle compact variant="editorial" />
          <button
            type="button"
            onClick={() => {
              logout()
              router.push('/admin/login')
            }}
            className="hidden font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted hover:text-ink sm:block"
          >
            [Log out]
          </button>
        </div>
      </div>
    </header>
  )
}
