'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import SpaciaLogo from '@/components/brand/SpaciaLogo'
import ThemeToggle from '@/components/theme/ThemeToggle'
import NavAuth from '../shared/NavAuth'
import ListPropertyLink from '../shared/ListPropertyLink'

const link = 'rounded-full px-4 py-2 text-[15px] font-medium text-ink transition-colors hover:bg-paper-2 focus-visible:outline-2 focus-visible:outline-campus'

export default function OhHeader() {
  const [open, setOpen] = useState(false)
  return (
    <header className="sticky top-0 z-50 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] max-w-[1320px] items-center justify-between gap-4 px-5 lg:px-8">
        <SpaciaLogo size="sm" tone="editorial" />
        <nav aria-label="Main" className="hidden items-center gap-1 rounded-full border border-line p-1 md:flex">
          <Link href="/listings" className={link}>Find rooms</Link>
          <Link href="/schools" className={link}>School guides</Link>
          <ListPropertyLink className={link}>List property</ListPropertyLink>
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <ThemeToggle compact variant="editorial" />
          <NavAuth loginClass="px-2 text-[15px] font-medium text-ink hover:text-campus" primaryClass="rounded-full bg-campus-fill px-5 py-2.5 text-[15px] font-semibold text-on-campus hover:opacity-90" />
        </div>
        <button type="button" onClick={() => setOpen((v) => !v)} className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-paper-2 text-ink md:hidden" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open && (
        <nav aria-label="Mobile" className="mx-3 mb-3 flex flex-col gap-1 rounded-3xl bg-paper-2 p-3 md:hidden">
          <Link href="/listings" onClick={() => setOpen(false)} className="rounded-2xl px-4 py-3 font-editorial text-2xl text-ink">Find rooms</Link>
          <Link href="/schools" onClick={() => setOpen(false)} className="rounded-2xl px-4 py-3 font-editorial text-2xl text-ink">School guides</Link>
          <ListPropertyLink onNavigate={() => setOpen(false)} className="rounded-2xl px-4 py-3 font-editorial text-2xl text-ink">List property</ListPropertyLink>
          <div className="mt-2 flex items-center gap-3 px-4 pb-2">
            <ThemeToggle compact variant="editorial" />
            <NavAuth loginClass="text-[15px] font-medium text-ink" primaryClass="rounded-full bg-campus-fill px-5 py-2.5 text-[15px] font-semibold text-on-campus" />
          </div>
        </nav>
      )}
    </header>
  )
}
