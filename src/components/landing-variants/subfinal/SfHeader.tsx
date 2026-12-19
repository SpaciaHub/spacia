'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Search } from 'lucide-react'
import SpaciaLogo from '@/components/brand/SpaciaLogo'
import AlertBell from '@/components/AlertBell'
import ThemeToggle from '@/components/theme/ThemeToggle'
import { matchSchools, useDirectory } from '@/lib/directory'
import NavAuth from '../shared/NavAuth'
import ListPropertyLink from '../shared/ListPropertyLink'
import { useSearchSubmit } from '../shared/useSearchSubmit'
import { SF_SECTIONS, tag } from './content'
import RollText from './RollText'

// ⌘K / Ctrl+K search palette: type a school, area or gate, or pick a school.
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const submit = useSearchSubmit()

  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => input.current?.focus(), 30)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(t)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  const { schools: directory } = useDirectory()
  const schools = matchSchools(directory, q).slice(0, 12)

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search rooms"
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-xl overflow-hidden rounded-xl border border-line bg-paper text-ink shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault()
                onClose()
                submit(q)
              }}
              className="flex items-center gap-3 border-b border-line px-5"
            >
              <Search className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
              <label className="flex-1">
                <span className="sr-only">School, area or gate</span>
                <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="School, area or gate" className="w-full bg-transparent py-5 text-lg outline-none placeholder:text-ink-muted" />
              </label>
              <button type="button" onClick={onClose} className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted hover:text-ink">[X] Close</button>
            </form>
            <ul className="max-h-[50vh] overflow-y-auto py-2">
              {schools.map((s) => (
                <li key={s.code}>
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      submit(s.code)
                    }}
                    className="flex w-full items-baseline justify-between gap-4 px-5 py-3 text-left hover:bg-paper-2"
                  >
                    <span>
                      <span className="font-semibold">{s.code}</span> <span className="text-ink-muted">· {s.name}</span>
                    </span>
                    <span className="hidden font-label text-[11px] uppercase tracking-[0.1em] text-ink-muted sm:block">{s.areas.slice(0, 3).join(' / ')}</span>
                  </button>
                </li>
              ))}
              <li>
                <Link href="/schools" onClick={onClose} className="flex items-center justify-between px-5 py-3 hover:bg-paper-2">
                  Browse all schools <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </li>
              <li>
                <Link href="/listings" onClick={onClose} className="flex items-center justify-between px-5 py-3 text-ink-muted hover:bg-paper-2 hover:text-ink">
                  All rooms <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default function SfHeader() {
  const [menu, setMenu] = useState(false)
  const [palette, setPalette] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${scrolled ? 'border-b border-line bg-paper/90 md:backdrop-blur-md' : 'border-b border-transparent'}`}>
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-6 lg:h-[72px] lg:px-10">
          <SpaciaLogo size="sm" tone="editorial" />
          <nav aria-label="Sections" className="hidden items-center gap-4 xl:flex">
            {SF_SECTIONS.map((s, i) => (
              <a key={s.id} href={`#${s.id}`} className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted transition-colors hover:text-ink">
                <span className="text-[var(--mo-signal)]">{tag(i)}</span> <RollText>{s.label}</RollText>
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-1 sm:gap-3">
            <AlertBell />
            <button type="button" onClick={() => setPalette(true)} className="hidden items-center gap-3 rounded-full border border-line bg-paper/85 py-2 pl-4 pr-2 text-sm text-ink-muted transition-colors hover:text-ink md:inline-flex">
              <Search className="h-4 w-4" aria-hidden="true" /> Search a school
              <kbd className="rounded-full bg-paper-2 px-2 py-0.5 font-label text-[11px] text-ink">⌘K</kbd>
            </button>
            <div className="hidden items-center gap-3 md:flex">
              <ThemeToggle compact variant="editorial" />
              <NavAuth loginClass="text-sm font-medium text-ink hover:text-[var(--mo-signal)]" primaryClass="rounded-full bg-[var(--mo-signal)] px-4 py-2 text-sm font-semibold text-[var(--mo-on-signal)] hover:opacity-90" />
            </div>
            <button type="button" onClick={() => setPalette(true)} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-paper/85 text-ink md:hidden" aria-label="Search">
              <Search className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setMenu(true)} className="rounded-full border border-line bg-paper/85 px-4 py-2 font-label text-[11px] uppercase tracking-[0.12em] text-ink xl:hidden" aria-expanded={menu}>
              [Menu]
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menu && (
          <motion.nav
            aria-label="Menu"
            className="fixed inset-0 z-[80] flex flex-col bg-paper px-5 pb-8 pt-5 text-ink sm:px-8"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.5, ease: [0.76, 0, 0.24, 1] }}
          >
            <div className="flex items-center justify-between">
              <SpaciaLogo size="sm" tone="editorial" />
              <button type="button" onClick={() => setMenu(false)} className="font-label text-[11px] uppercase tracking-[0.12em]">[X] Close</button>
            </div>
            <ul className="mt-12 flex flex-col gap-1">
              {SF_SECTIONS.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} onClick={() => setMenu(false)} className="flex items-baseline gap-4 py-2 font-display text-5xl font-semibold tracking-[-0.04em]">
                    <span className="font-label text-xs font-normal tracking-normal text-[var(--mo-signal)]">{tag(i)}</span>
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-line pt-6">
              <ListPropertyLink onNavigate={() => setMenu(false)} className="font-label text-xs uppercase tracking-[0.12em] text-ink-muted">[List a property]</ListPropertyLink>
              <div className="ml-auto flex items-center gap-3">
                <ThemeToggle compact variant="editorial" />
                <NavAuth loginClass="text-sm font-medium" primaryClass="rounded-full bg-[var(--mo-signal)] px-4 py-2 text-sm font-semibold text-[var(--mo-on-signal)]" />
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      <CommandPalette open={palette} onClose={() => setPalette(false)} />
    </>
  )
}
