import Link from 'next/link'
import { SCHOOLS } from '@/lib/schools'

const LINKS = [
  { href: '/listings', label: 'Find rooms' },
  { href: '/schools', label: 'School guides' },
  { href: '/signup', label: 'Sign up' },
  { href: '/login', label: 'Log in' },
  { href: '/privacy', label: 'Privacy' },
]

const headingClass = 'font-label text-[10px] uppercase tracking-[0.1em] text-ink-muted'
const linkClass = 'text-sm text-ink transition-colors hover:text-campus'

export default function LandingFooter() {
  return (
    <footer data-landing-footer className="overflow-hidden border-t border-ink bg-paper">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 md:grid-cols-12 md:gap-x-10 lg:py-16">
          <p className="col-span-2 max-w-sm font-display text-2xl font-medium leading-tight tracking-[-0.02em] text-ink sm:text-3xl md:col-span-6">
            Student housing with <em className="font-editorial font-normal italic">fewer surprises.</em>
          </p>
          <nav aria-label="Footer" className="md:col-span-3">
            <p className={headingClass}>Spacia</p>
            <ul className="mt-4 space-y-2">
              {LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-label="School guides" className="md:col-span-3">
            <p className={headingClass}>Schools</p>
            <ul className="mt-4 space-y-2">
              {Object.entries(SCHOOLS).map(([slug, school]) => (
                <li key={slug}>
                  <Link href={`/schools/${slug}`} className={linkClass}>
                    {school.code} <span className="text-ink-muted">· {school.city}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="flex flex-col gap-3 border-t border-line py-6 font-label text-[10px] uppercase tracking-[0.1em] text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Spacia · Find your space before you arrive</p>
          <a href="#top" className="w-fit transition-colors hover:text-ink">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  )
}
