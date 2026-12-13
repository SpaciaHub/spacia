import Link from 'next/link'
import { ArrowUp } from 'lucide-react'
import SpaciaLogo from '@/components/brand/SpaciaLogo'

const LINKS = [
  ['/listings', 'Find rooms'],
  ['/schools', 'School guides'],
  ['/signup', 'Sign up'],
  ['/login', 'Log in'],
  ['/privacy', 'Privacy'],
] as const

// Homepage footer. Phones: logo and line on top, links in two roomy columns, then a small bottom row.
// Large screens: one row, as before.
export default function SfFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto max-w-[1600px] px-5 pb-8 pt-12 sm:px-6 lg:flex lg:items-center lg:justify-between lg:gap-8 lg:px-10 lg:py-10">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-8">
          <SpaciaLogo size="sm" tone="editorial" />
          <p className="font-editorial text-2xl italic leading-tight text-ink lg:hidden">Find your space before you arrive.</p>
        </div>

        <nav aria-label="Footer" className="mt-10 border-t border-line lg:mt-0 lg:border-0">
          <ul className="grid grid-cols-2 lg:flex lg:gap-6">
            {LINKS.map(([href, label]) => (
              <li key={href} className="border-b border-line last:col-span-2 lg:border-0">
                <Link href={href} className="block py-4 text-[15px] text-ink hover:text-[var(--mo-signal)] lg:py-0 lg:font-label lg:text-[11px] lg:uppercase lg:tracking-[0.12em] lg:text-ink-muted lg:hover:text-ink">
                  <span className="hidden lg:inline">[</span>{label}<span className="hidden lg:inline">]</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-8 flex items-center justify-between gap-4 lg:mt-0">
          <p className="hidden font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted lg:block">Find your space before you arrive.</p>
          <p className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted lg:hidden">© {new Date().getFullYear()} Spacia</p>
          <a href="#top" className="inline-flex items-center gap-2 font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted hover:text-ink lg:hidden">
            Back to top <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  )
}
