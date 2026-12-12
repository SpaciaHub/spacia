'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import SpaciaLogo from '@/components/brand/SpaciaLogo'
import ThemeToggle from '@/components/theme/ThemeToggle'
import NavAuth from '../shared/NavAuth'
import ListPropertyLink from '../shared/ListPropertyLink'

function Line({ color, n }: { color: string; n: string }) {
  return (
    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-[#fff]" style={{ background: color }} aria-hidden="true">
      {n}
    </span>
  )
}

const link = 'inline-flex items-center gap-2 text-sm font-semibold text-ink hover:underline underline-offset-4 decoration-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus'

export default function WfHeader() {
  const [open, setOpen] = useState(false)
  return (
    <header className="sticky top-0 z-50 border-b-2 border-ink bg-paper">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-6 px-5 lg:px-10">
        <SpaciaLogo size="sm" tone="editorial" />
        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          <Link href="/listings" className={link}><Line color="#1e7a4c" n="1" /> Find rooms</Link>
          <Link href="/schools" className={link}><Line color="#2f5fd0" n="2" /> School guides</Link>
          <ListPropertyLink className={link}><Line color="#d9480f" n="3" /> List property</ListPropertyLink>
        </nav>
        <div className="hidden items-center gap-4 lg:flex">
          <ThemeToggle compact variant="editorial" />
          <NavAuth loginClass="text-sm font-semibold text-ink hover:underline underline-offset-4" primaryClass="bg-keke px-4 py-2 text-sm font-bold text-[#111211] hover:brightness-95" />
        </div>
        <button type="button" onClick={() => setOpen((v) => !v)} className="inline-flex h-10 w-10 items-center justify-center border-2 border-ink text-ink lg:hidden" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}>
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>
      {open && (
        <nav aria-label="Mobile" className="flex flex-col border-t-2 border-ink px-5 py-4 lg:hidden">
          <Link href="/listings" onClick={() => setOpen(false)} className="flex items-center gap-3 border-b border-line py-4 text-2xl font-bold text-ink"><Line color="#1e7a4c" n="1" /> Find rooms</Link>
          <Link href="/schools" onClick={() => setOpen(false)} className="flex items-center gap-3 border-b border-line py-4 text-2xl font-bold text-ink"><Line color="#2f5fd0" n="2" /> School guides</Link>
          <ListPropertyLink onNavigate={() => setOpen(false)} className="flex items-center gap-3 py-4 text-2xl font-bold text-ink"><Line color="#d9480f" n="3" /> List property</ListPropertyLink>
          <div className="mt-3 flex items-center gap-4">
            <ThemeToggle compact variant="editorial" />
            <NavAuth loginClass="text-sm font-semibold text-ink" primaryClass="bg-keke px-5 py-2.5 text-sm font-bold text-[#111211]" />
          </div>
        </nav>
      )}
    </header>
  )
}
