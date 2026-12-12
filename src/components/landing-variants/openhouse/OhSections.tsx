import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, BadgeCheck, Check, GraduationCap, HeartHandshake, X } from 'lucide-react'
import { PHOTOS, SAMPLE_RECEIPT, formatNaira } from '@/components/landing/content'
import { SCHOOLS } from '@/lib/schools'
import ListPropertyLink from '../shared/ListPropertyLink'

const h2 = 'font-editorial text-4xl font-semibold leading-[1.02] tracking-[-0.03em] sm:text-6xl'

export function OhCost() {
  const lines = SAMPLE_RECEIPT.lines
  const total = lines.reduce((s, l) => s + l.amount, 0)
  const max = Math.max(...lines.map((l) => l.amount))
  return (
    <section aria-labelledby="oh-cost" className="bg-paper-2">
      <div className="mx-auto grid max-w-[1320px] gap-12 px-5 py-24 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:px-8 lg:py-32">
        <div>
          <h2 id="oh-cost" className={h2}>Know the total. Not just the rent.</h2>
          <p className="mt-5 max-w-md text-lg text-ink-muted">Every fee you pay before you move in is on the listing, so nobody gets a surprise at the gate.</p>
        </div>
        <div className="rounded-[32px] bg-[var(--oh-card)] p-6 shadow-[0_30px_60px_-35px_rgb(0_0_0/0.4)] sm:p-8">
          <div className="flex items-center justify-between">
            <p className="font-semibold">{SAMPLE_RECEIPT.title}</p>
            <span className="rounded-full bg-paper-2 px-3 py-1 font-label text-[11px] uppercase tracking-wider text-ink-muted">Sample</span>
          </div>
          <ul className="mt-6 space-y-4">
            {lines.map((l) => (
              <li key={l.label} className="grid grid-cols-[110px_1fr_auto] items-center gap-3 text-sm sm:grid-cols-[130px_1fr_auto]">
                <span className="text-ink-muted">{l.label}</span>
                <span className="h-3 rounded-full bg-paper-2">
                  <span className="block h-3 rounded-full bg-campus-fill" style={{ width: l.amount ? `${Math.max(4, (l.amount / max) * 100)}%` : '0%' }} />
                </span>
                <span className={`w-20 text-right font-semibold ${l.amount ? '' : 'text-[var(--oh-clay)]'}`}>{l.amount ? formatNaira(l.amount) : 'None'}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex items-center justify-between rounded-2xl bg-paper-2 px-5 py-4">
            <span className="font-semibold">Total to move in</span>
            <span className="font-editorial text-2xl font-semibold tracking-tight sm:text-3xl">{formatNaira(total)}</span>
          </div>
        </div>
      </div>
    </section>
  )
}

const CHECKS = ['Water source', 'Prepaid meter', 'Entrance & gate', 'Bathroom', 'Kitchen', 'Bedroom']

export function OhTrust() {
  return (
    <section aria-labelledby="oh-trust" className="mx-auto max-w-[1320px] px-5 py-24 lg:px-8 lg:py-32">
      <h2 id="oh-trust" className={`${h2} max-w-3xl`}>Built for students, and the parents paying.</h2>
      <div className="mt-14 grid gap-5 lg:grid-cols-3">
        <div className="relative min-h-[420px] overflow-hidden rounded-[32px] lg:row-span-2 lg:min-h-0">
          <Image src={PHOTOS.compound} alt="Sample compound with a checked gate" fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover" />
          <div className="absolute inset-x-4 bottom-4 rounded-3xl bg-[var(--oh-card)] p-5">
            <p className="text-sm font-semibold text-ink-muted">Proof checklist</p>
            <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
              {CHECKS.map((c) => (
                <li key={c} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-campus" aria-hidden="true" />{c}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="rounded-[32px] bg-paper-2 p-8">
          <GraduationCap className="h-8 w-8 text-campus" aria-hidden="true" />
          <h3 className="mt-6 font-editorial text-3xl font-semibold tracking-tight">For students</h3>
          <p className="mt-3 text-ink-muted">Compare rooms by walking time to your gate, look inside in 360°, and book a viewing for when you arrive.</p>
        </div>
        <div className="rounded-[32px] bg-paper-2 p-8">
          <HeartHandshake className="h-8 w-8 text-[var(--oh-clay)]" aria-hidden="true" />
          <h3 className="mt-6 font-editorial text-3xl font-semibold tracking-tight">For parents</h3>
          <p className="mt-3 text-ink-muted">See the agent&rsquo;s verification, the exact fees and the deposit protection before anyone sends money.</p>
        </div>
        <div className="rounded-[32px] bg-campus-fill p-8 text-on-campus lg:col-span-2">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <p className="flex items-center gap-2 font-semibold"><BadgeCheck className="h-5 w-5" aria-hidden="true" /> Verified means checked</p>
              <p className="mt-2 max-w-lg opacity-85">Agents and landlords are verified, and each listing&rsquo;s proof is reviewed. Listings without proof say so.</p>
            </div>
            <p className="flex shrink-0 items-center gap-2 rounded-full bg-[#fff]/15 px-4 py-2 text-sm"><X className="h-4 w-4" aria-hidden="true" /> No proof? Marked clearly</p>
          </div>
        </div>
      </div>
    </section>
  )
}

const SCHOOL_PHOTOS = [PHOTOS.bedroom, PHOTOS.twinRoom, PHOTOS.sharedRoom, PHOTOS.livingRoom, PHOTOS.compound]

export function OhSchools() {
  return (
    <section aria-labelledby="oh-schools" className="mx-auto max-w-[1320px] px-5 pb-24 lg:px-8 lg:pb-32">
      <div className="flex items-end justify-between gap-6">
        <h2 id="oh-schools" className={h2}>Pick your school.</h2>
        <Link href="/schools" className="hidden items-center gap-2 rounded-full bg-paper-2 px-5 py-2.5 text-sm font-semibold hover:bg-ink hover:text-paper sm:inline-flex">All guides <ArrowRight className="h-4 w-4" /></Link>
      </div>
      <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {Object.entries(SCHOOLS).map(([slug, s], i) => (
          <li key={slug}>
            <Link href={`/schools/${slug}`} className="group flex items-center gap-4 rounded-[28px] bg-paper-2 p-3 pr-5 transition-colors hover:bg-[var(--oh-card)] hover:shadow-[0_20px_40px_-25px_rgb(0_0_0/0.4)] lg:flex-col lg:items-start lg:p-3 lg:pr-3">
              <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[20px] lg:h-40 lg:w-full">
                <Image src={SCHOOL_PHOTOS[i]} alt="" fill sizes="(min-width: 1024px) 20vw, 80px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
              </span>
              <span className="min-w-0 flex-1 lg:px-2 lg:pb-3">
                <span className="flex items-center justify-between font-editorial text-2xl font-semibold">{s.code}<ArrowUpRight className="h-5 w-5 text-ink-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" /></span>
                <span className="mt-1 block truncate text-sm text-ink-muted">{s.areas.join(', ')}</span>
                <span className="mt-2 block text-sm font-semibold">{s.averageRent}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

const STEPS = [
  { t: 'Search by school', b: 'Rooms sorted by area and walk to the gate.' },
  { t: 'Look inside', b: 'Photos, 360°, floor plan and the full cost.' },
  { t: 'Book a viewing', b: 'Pick a time with a verified agent and track it.' },
]

export function OhSteps() {
  return (
    <section aria-label="How it works" className="mx-auto max-w-[1320px] px-5 pb-24 lg:px-8 lg:pb-32">
      <ol className="grid gap-3 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.t} className="flex items-start gap-4 rounded-[28px] border border-line p-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--oh-clay)] font-editorial text-lg font-semibold text-[#fff]">{i + 1}</span>
            <div>
              <h3 className="font-editorial text-2xl font-semibold tracking-tight">{s.t}</h3>
              <p className="mt-1 text-ink-muted">{s.b}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function OhListers() {
  return (
    <section aria-labelledby="oh-listers" className="px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="mx-auto grid max-w-[1320px] overflow-hidden rounded-[40px] bg-[#1f1b16] text-[#f6efe5] lg:grid-cols-2">
        <div className="p-8 sm:p-12 lg:p-16">
          <p className="text-sm font-semibold text-[#e9906c]">For landlords and agents</p>
          <h2 id="oh-listers" className="mt-4 font-editorial text-4xl font-semibold leading-[1.02] tracking-[-0.03em] sm:text-6xl">Show students the real place.</h2>
          <p className="mt-5 max-w-md text-lg opacity-75">Photos, 360° tours and exact fees on one page. Get serious enquiries and keep track of every viewing.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ListPropertyLink className="inline-flex items-center justify-center gap-2 rounded-full bg-[#f6efe5] px-6 py-3.5 font-semibold text-[#1f1b16] hover:opacity-90">Create lister account <ArrowRight className="h-4 w-4" aria-hidden="true" /></ListPropertyLink>
            <Link href="/listings" className="inline-flex items-center justify-center rounded-full border border-[#f6efe5]/30 px-6 py-3.5 font-semibold hover:bg-[#f6efe5]/10">See the student view</Link>
          </div>
        </div>
        <div className="relative min-h-[300px]">
          <Image src={PHOTOS.livingRoom} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
        </div>
      </div>
    </section>
  )
}

export function OhFooter() {
  return (
    <footer className="mx-auto max-w-[1320px] px-5 py-14 lg:px-8">
      <div className="flex flex-col justify-between gap-10 md:flex-row">
        <p className="max-w-xs font-editorial text-3xl font-semibold leading-tight tracking-tight">Find your space before you arrive.</p>
        <div className="grid grid-cols-2 gap-x-16 gap-y-3 text-[15px]">
          <Link href="/listings" className="text-ink-muted hover:text-ink">Find rooms</Link>
          <Link href="/schools" className="text-ink-muted hover:text-ink">School guides</Link>
          <Link href="/signup" className="text-ink-muted hover:text-ink">Sign up</Link>
          <Link href="/login" className="text-ink-muted hover:text-ink">Log in</Link>
          <Link href="/privacy" className="text-ink-muted hover:text-ink">Privacy</Link>
        </div>
      </div>
      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-sm text-ink-muted">
        <span>© 2026 Spacia</span>
        <span className="flex flex-wrap gap-2">
          {Object.entries(SCHOOLS).map(([slug, s]) => (
            <Link key={slug} href={`/schools/${slug}`} className="rounded-full bg-paper-2 px-3 py-1 font-semibold text-ink hover:bg-ink hover:text-paper">{s.code}</Link>
          ))}
        </span>
      </div>
    </footer>
  )
}
