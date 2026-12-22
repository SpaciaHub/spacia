'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion'
import { ArrowUpRight, Minus, Plus } from 'lucide-react'
import { PHOTOS } from '@/components/landing/content'
import { SCHOOLS, type SchoolSlug } from '@/lib/schools'
import SpaciaLogo from '@/components/brand/SpaciaLogo'
import { useAuth } from '@/context/AuthContext'
import ListPropertyLink from '../shared/ListPropertyLink'
import { MO_FEES, naira } from './content'

function Label({ n, children }: { n?: string; children: React.ReactNode }) {
  return (
    <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted">
      {n && <span className="text-[var(--mo-signal)]">{n}</span>} {children}
    </p>
  )
}

/* ---------- [03] Proof ---------- */

const PROOF = [
  { title: 'Agent identity', body: 'Every agent and landlord shows ID before a room goes live. You see who you are dealing with.', photo: PHOTOS.compound },
  { title: 'Permission to list', body: 'We check the agent has the owner’s go-ahead to show the room, so it isn’t someone else’s listing reposted.', photo: PHOTOS.livingRoom },
  { title: 'Exact rent and every fee', body: 'Rent, agreement, caution, service charge and agency fee, each on its own line. The total is the total.', photo: null },
  { title: 'Availability confirmed', body: 'Agents reconfirm each room is still free. Rooms that go quiet drop out of search.', photo: PHOTOS.bedroom },
  { title: 'Water, power and security', body: 'A checklist for each room: water source, meter type, gate and lighting, with photos.', photo: PHOTOS.sharedRoom },
  { title: 'Viewing tracked', body: 'Book a time, get it confirmed, and keep the history. No chasing anyone on WhatsApp.', photo: PHOTOS.twinRoom },
] as const

const feeTotal = MO_FEES.reduce((s, f) => s + f.amount, 0)

export function MoProof() {
  const [open, setOpen] = useState(2)
  const item = PROOF[open]

  return (
    <section id="proof" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto max-w-[1600px] px-4 py-20 sm:px-6 lg:px-10 lg:py-28">
        <Label n="[03]">Proof</Label>
        <h2 className="mt-4 max-w-4xl font-display text-[clamp(2.4rem,5.4vw,5.5rem)] font-semibold leading-[0.9] tracking-[-0.05em] text-ink">
          Proof in <span className="font-editorial font-normal italic text-[var(--mo-signal)]">every</span> listing.
        </h2>

        <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <ol className="border-t border-line lg:col-span-6">
            {PROOF.map((p, i) => {
              const isOpen = open === i
              return (
                <li key={p.title} className="border-b border-line">
                  <button type="button" onClick={() => setOpen(i)} aria-expanded={isOpen} className="group flex w-full items-baseline gap-5 py-5 text-left">
                    <span className={`font-label text-xs ${isOpen ? 'text-[var(--mo-signal)]' : 'text-ink-muted'}`}>{String(i + 1).padStart(2, '0')}</span>
                    <span className={`flex-1 font-display text-2xl font-semibold tracking-[-0.03em] sm:text-3xl ${isOpen ? 'text-ink' : 'text-ink-muted group-hover:text-ink'}`}>{p.title}</span>
                    {isOpen ? <Minus className="h-5 w-5 text-ink" aria-hidden="true" /> : <Plus className="h-5 w-5 text-ink-muted" aria-hidden="true" />}
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden pl-9 text-ink-muted">
                        <span className="block max-w-md pb-6 leading-7">{p.body}</span>
                      </motion.p>
                    )}
                  </AnimatePresence>
                </li>
              )
            })}
          </ol>

          <div className="lg:col-span-6">
            <div className="relative h-[440px] overflow-hidden rounded-lg bg-paper-2 sm:h-auto sm:aspect-[4/3] lg:sticky lg:top-24">
              <AnimatePresence mode="wait">
                <motion.div key={open} className="absolute inset-0" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
                  {item.photo ? (
                    <Image src={item.photo} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
                  ) : (
                    <div className="flex h-full flex-col justify-center px-6 sm:px-12">
                      <p className="font-label text-[11px] uppercase tracking-[0.14em] text-ink-muted">Self-contain, Akoka · Sample</p>
                      <dl className="mt-4 divide-y divide-line border-y border-line font-label text-sm">
                        {MO_FEES.map((f) => (
                          <div key={f.label} className="flex justify-between py-2.5">
                            <dt className="text-ink-muted">{f.label}</dt>
                            <dd className="text-ink">{naira(f.amount)}</dd>
                          </div>
                        ))}
                      </dl>
                      <div className="mt-4 flex items-baseline justify-between">
                        <span className="font-label text-xs uppercase tracking-[0.12em] text-ink-muted">Total to move in</span>
                        <span className="font-display text-4xl font-semibold tracking-[-0.04em] text-[var(--mo-signal)] sm:text-5xl">{naira(feeTotal)}</span>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
              <span className="absolute left-4 top-4 rounded-full bg-black/55 px-3 py-1 font-label text-[11px] tracking-[0.12em] text-[#f1efe8] backdrop-blur-md">[{String(open + 1).padStart(2, '0')}]</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- Definition ---------- */

export function MoDefinition() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-8 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-28">
        <div className="lg:col-span-5">
          <p className="font-display text-[clamp(4rem,11vw,11rem)] font-semibold leading-[0.8] tracking-[-0.06em] text-ink">Spacia</p>
          <p className="mt-4 font-label text-sm text-ink-muted">/ˈspeɪ.ʃə/ <span className="text-[var(--mo-signal)]">[noun]</span></p>
        </div>
        <ol className="flex flex-col justify-end gap-6 lg:col-span-6 lg:col-start-7">
          {[
            ['[to see]', 'A room you have already seen, properly, before you travel to it.'],
            ['[to trust]', 'An agent whose ID and permission to list have been checked.'],
            ['[to budget]', 'The full price, every fee on its own line, before you pay anything.'],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-5 border-t border-line pt-5">
              <span className="font-display text-2xl font-semibold text-ink-muted">{i + 1}.</span>
              <p className="text-xl leading-8 text-ink sm:text-2xl sm:leading-9">
                <span className="mr-2 font-label text-xs uppercase tracking-[0.12em] text-[var(--mo-signal)]">{t}</span>
                {d}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* ---------- [04] Schools ---------- */

const SCHOOL_PHOTOS: Record<SchoolSlug, string> = {
  unilag: PHOTOS.bedroom,
  ui: PHOTOS.compound,
  abu: PHOTOS.sharedRoom,
  oau: PHOTOS.twinRoom,
  unn: PHOTOS.livingRoom,
}

export function MoSchools() {
  const [active, setActive] = useState<SchoolSlug | null>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 260, damping: 28 })
  const sy = useSpring(y, { stiffness: 260, damping: 28 })
  const entries = Object.entries(SCHOOLS) as [SchoolSlug, (typeof SCHOOLS)[SchoolSlug]][]

  return (
    <section id="schools" className="relative scroll-mt-16 border-t border-line">
      <div
        className="mx-auto max-w-[1600px] px-4 py-20 sm:px-6 lg:px-10 lg:py-28"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          x.set(e.clientX - r.left)
          y.set(e.clientY - r.top)
        }}
        onPointerLeave={() => setActive(null)}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Label n="[04]">Schools</Label>
            <h2 className="mt-4 font-display text-[clamp(2.4rem,5.4vw,5.5rem)] font-semibold leading-[0.9] tracking-[-0.05em] text-ink">
              Start with <span className="font-editorial font-normal italic text-[var(--mo-signal)]">your</span> school.
            </h2>
          </div>
          <p className="max-w-sm text-ink-muted">Each guide covers the areas students live in, the gates they use and what rent usually costs.</p>
        </div>

        <ul className="mt-12 border-t border-line">
          {entries.map(([slug, s], i) => (
            <li key={slug} className="border-b border-line">
              <Link
                href={`/schools/${slug}`}
                onPointerEnter={() => setActive(slug)}
                onFocus={() => setActive(slug)}
                className="group grid grid-cols-[auto_1fr_auto] items-baseline gap-4 py-5 sm:gap-8 lg:py-6"
              >
                <span className="font-label text-xs text-ink-muted group-hover:text-[var(--mo-signal)]">[{String(i + 1).padStart(2, '0')}]</span>
                <span className="min-w-0">
                  <span className="block font-display text-[clamp(2.2rem,6vw,6rem)] font-semibold leading-[0.9] tracking-[-0.05em] text-ink transition-transform duration-500 group-hover:translate-x-3">{s.code}</span>
                  <span className="mt-2 block text-sm text-ink-muted sm:hidden">{s.name}</span>
                </span>
                <span className="hidden text-right sm:block">
                  <span className="block text-ink">{s.name}</span>
                  <span className="mt-1 block font-label text-[11px] uppercase tracking-[0.1em] text-ink-muted">{s.areas.join(' · ')}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* Photo that follows the pointer over the list (pointer devices only) */}
      <AnimatePresence>
        {active && (
          <motion.div
            aria-hidden="true"
            style={{ left: sx, top: sy }}
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none absolute z-10 hidden h-[220px] w-[300px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-md shadow-2xl [@media(hover:hover)]:block"
          >
            <Image src={SCHOOL_PHOTOS[active]} alt="" fill sizes="300px" className="object-cover" />
            <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2.5 py-1 font-label text-[10px] uppercase tracking-[0.12em] text-[#f1efe8]">Sample room · {SCHOOLS[active].areas[0]}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

/* ---------- [05] Questions ---------- */

const FAQ = [
  {
    group: 'Students',
    items: [
      ['Are the rooms real?', 'Every room is listed by an agent or landlord whose ID we have checked, with photos and a proof checklist. Rooms that stop being confirmed drop out of search.'],
      ['What will I actually pay?', 'The listing shows rent and every extra fee on its own line, with the total to move in. If a fee is not listed, you should not be asked for it.'],
      ['Do I still need to visit?', 'You can see most of what matters from home. When you are ready, book a viewing and track it in your dashboard.'],
    ],
  },
  {
    group: 'Parents',
    items: [
      ['Can I check a room for my child?', 'Yes. Open the listing, take the 360° tour, read the checklist and see the agent’s verified profile.'],
      ['What if the room is not as shown?', 'Report the listing from its page. Our team reviews reports and can take a listing down.'],
    ],
  },
  {
    group: 'Agents',
    items: [
      ['Why list on Spacia?', 'Your rooms look better and more trustworthy than a WhatsApp post, and viewing requests arrive organised in one place.'],
      ['What do I need to list?', 'Your ID, permission from the owner, clear photos, and the exact rent and fees.'],
    ],
  },
] as const

export function MoQuestions() {
  const [open, setOpen] = useState<string | null>('Are the rooms real?')
  return (
    <section id="questions" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-10 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-28">
        <div className="lg:col-span-4">
          <Label n="[05]">Questions</Label>
          <h2 className="mt-4 font-display text-[clamp(2.4rem,4.5vw,4.5rem)] font-semibold leading-[0.9] tracking-[-0.05em] text-ink">
            Asked <span className="font-editorial font-normal italic text-[var(--mo-signal)]">often</span>.
          </h2>
        </div>
        <div className="flex flex-col gap-10 lg:col-span-7 lg:col-start-6">
          {FAQ.map((g) => (
            <div key={g.group}>
              <p className="font-label text-[11px] uppercase tracking-[0.14em] text-[var(--mo-signal)]">[{g.group}]</p>
              <ul className="mt-3 border-t border-line">
                {g.items.map(([q, a]) => {
                  const isOpen = open === q
                  return (
                    <li key={q} className="border-b border-line">
                      <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : q)} className="flex w-full items-center justify-between gap-4 py-4 text-left text-lg font-medium text-ink">
                        {q}
                        {isOpen ? <Minus className="h-4 w-4 shrink-0" aria-hidden="true" /> : <Plus className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />}
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden text-ink-muted">
                            <span className="block max-w-xl pb-5 leading-7">{a}</span>
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------- Close + footer ---------- */

export function MoClose() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-[1600px] px-4 py-24 sm:px-6 lg:px-10 lg:py-36">
        <h2 className="font-display text-[clamp(3rem,10vw,10rem)] font-semibold leading-[0.85] tracking-[-0.06em] text-ink">
          Moving soon?
          <br />
          You know where to <span className="font-editorial font-normal italic text-[var(--mo-signal)]">look</span>.
        </h2>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/listings" className="inline-flex items-center gap-2 rounded-full bg-[var(--mo-signal)] px-7 py-4 font-semibold text-[var(--mo-on-signal)] hover:opacity-90">
            Find rooms <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <ListPropertyLink className="inline-flex items-center gap-2 rounded-full border border-line px-7 py-4 font-semibold text-ink hover:bg-paper-2">List a property</ListPropertyLink>
        </div>
      </div>
    </section>
  )
}

export function MoFooter() {
  const { user, loading } = useAuth()
  const links = [
    ['/listings', 'Find rooms'],
    ['/schools', 'School guides'],
    ...(!loading && !user ? [['/signup', 'Sign up'], ['/login', 'Log in']] : []),
    ['/privacy', 'Privacy'],
  ]
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-6 px-4 py-10 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-10">
        <SpaciaLogo size="sm" tone="editorial" />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted hover:text-ink">
              [{label}]
            </Link>
          ))}
        </nav>
        <p className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted">Find your space before you arrive.</p>
      </div>
    </footer>
  )
}
