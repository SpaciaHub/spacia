'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import SpaciaLogo from '@/components/brand/SpaciaLogo'
import NavAuth from '../shared/NavAuth'
import ListPropertyLink from '../shared/ListPropertyLink'

const link = 'text-sm text-ink/80 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus'

export default function VfHeader() {
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${solid || open ? 'bg-paper/95 border-b border-line' : 'bg-gradient-to-b from-black/60 to-transparent'}`}>
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-6 px-5 lg:px-10">
        <SpaciaLogo size="sm" tone="editorial" />
        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          <Link href="/listings" className={link}>Find rooms</Link>
          <Link href="/schools" className={link}>School guides</Link>
          <ListPropertyLink className={link}>List property</ListPropertyLink>
        </nav>
        <div className="hidden items-center gap-5 md:flex">
          <NavAuth loginClass={link} primaryClass="rounded-full bg-campus-fill px-4 py-2 text-sm font-medium text-on-campus transition-opacity hover:opacity-90" />
        </div>
        <button type="button" onClick={() => setOpen((v) => !v)} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink md:hidden" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'}>
          {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>
      {open && (
        <nav aria-label="Mobile" className="flex flex-col gap-1 border-t border-line px-5 pb-6 pt-3 md:hidden">
          <Link href="/listings" onClick={() => setOpen(false)} className="py-3 text-2xl font-medium text-ink">Find rooms</Link>
          <Link href="/schools" onClick={() => setOpen(false)} className="py-3 text-2xl font-medium text-ink">School guides</Link>
          <ListPropertyLink onNavigate={() => setOpen(false)} className="py-3 text-2xl font-medium text-ink">List property</ListPropertyLink>
          <div className="mt-4 flex items-center gap-4">
            <NavAuth loginClass="text-sm text-ink" primaryClass="rounded-full bg-campus-fill px-5 py-2.5 text-sm font-medium text-on-campus" />
          </div>
        </nav>
      )}
    </header>
  )
}
