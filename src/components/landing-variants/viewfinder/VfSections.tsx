import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import { PHOTOS, SAMPLE_RECEIPT, formatNaira } from '@/components/landing/content'
import { SCHOOLS } from '@/lib/schools'
import ListPropertyLink from '../shared/ListPropertyLink'

const PROOF = [
  { label: 'Water source', note: 'Borehole, on the compound', photo: PHOTOS.compound, pos: 'object-center' },
  { label: 'Prepaid meter', note: 'Each room has its own', photo: PHOTOS.livingRoom, pos: 'object-right' },
  { label: 'Entrance & gate', note: 'Gate locks at night', photo: PHOTOS.compound, pos: 'object-top' },
  { label: 'Bathroom', note: 'Private, tiled, working shower', photo: PHOTOS.sharedRoom, pos: 'object-left' },
  { label: 'Kitchen', note: 'Kitchenette inside the room', photo: PHOTOS.livingRoom, pos: 'object-left' },
  { label: 'Bedroom', note: 'Measured: 3.6 m × 4.2 m', photo: PHOTOS.bedroom, pos: 'object-center' },
]

export function VfProof() {
  return (
    <section aria-labelledby="vf-proof" className="border-t border-line bg-paper text-ink">
      <div className="mx-auto max-w-[1600px] px-5 py-24 lg:px-10 lg:py-32">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <h2 id="vf-proof" className="max-w-2xl text-4xl font-semibold leading-[1.02] tracking-[-0.03em] sm:text-6xl">Proof for the parts that usually get hidden.</h2>
          <p className="max-w-sm text-lg text-ink-muted">Verified listings show each item with a photo. Listings without proof are clearly marked.</p>
        </div>
        <ul className="no-scrollbar -mx-5 mt-14 flex snap-x gap-4 overflow-x-auto px-5 lg:mx-0 lg:grid lg:grid-cols-6 lg:overflow-visible lg:px-0">
          {PROOF.map((p) => (
            <li key={p.label} className="w-[68vw] shrink-0 snap-start sm:w-[40vw] lg:w-auto">
              <div className="relative aspect-[3/4] overflow-hidden rounded-2xl">
                <Image src={p.photo} alt="" fill sizes="(min-width: 1024px) 16vw, 68vw" className={`object-cover ${p.pos}`} />
                <span className="absolute left-3 top-3 inline-flex h-7 w-7 items-center justify-center rounded-full bg-campus-fill text-on-campus">
                  <Check className="h-4 w-4" aria-label="Checked" />
                </span>
              </div>
              <p className="mt-4 font-medium">{p.label}</p>
              <p className="text-sm text-ink-muted">{p.note}</p>
            </li>
          ))}
        </ul>
        <p className="mt-6 font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted">Sample listing</p>
      </div>
    </section>
  )
}

const SEGMENT_COLORS = ['#f2f1ec', '#8fd3ae', '#f2c230', '#6d8fd6', '#c58bd9', '#888']

export function VfCost() {
  const lines = SAMPLE_RECEIPT.lines
  const total = lines.reduce((s, l) => s + l.amount, 0)
  const shown = lines.filter((l) => l.amount > 0)
  return (
    <section aria-labelledby="vf-cost" className="bg-paper-2 text-ink">
      <div className="mx-auto grid max-w-[1600px] gap-14 px-5 py-24 lg:grid-cols-2 lg:px-10 lg:py-32">
        <div>
          <h2 id="vf-cost" className="text-4xl font-semibold leading-[1.02] tracking-[-0.03em] sm:text-6xl">The full move-in cost. Up front.</h2>
          <p className="mt-5 max-w-md text-lg text-ink-muted">Rent, agency, agreement, caution and service charge, listed before you call anyone.</p>
        </div>
        <div>
          <p className="font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted">Sample · {SAMPLE_RECEIPT.title}</p>
          <p className="mt-3 text-6xl font-semibold tracking-[-0.04em] sm:text-8xl">{formatNaira(total)}</p>
          <div className="mt-8 flex h-3 w-full overflow-hidden rounded-full" aria-hidden="true">
            {shown.map((l, i) => (
              <span key={l.label} style={{ width: `${(l.amount / total) * 100}%`, background: SEGMENT_COLORS[i] }} />
            ))}
          </div>
          <dl className="mt-8 divide-y divide-line border-y border-line">
            {lines.map((l) => {
              const i = shown.findIndex((s) => s.label === l.label)
              return (
                <div key={l.label} className="flex items-center justify-between py-3.5">
                  <dt className="flex items-center gap-3 text-ink-muted">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: i >= 0 ? SEGMENT_COLORS[i] : 'transparent', border: i < 0 ? '1px solid currentColor' : undefined }} aria-hidden="true" />
                    {l.label}
                  </dt>
                  <dd className="font-label text-sm">{l.amount ? formatNaira(l.amount) : '₦0 · none'}</dd>
                </div>
              )
            })}
          </dl>
        </div>
      </div>
    </section>
  )
}

const SCHOOL_PHOTOS = [PHOTOS.compound, PHOTOS.bedroom, PHOTOS.twinRoom, PHOTOS.sharedRoom, PHOTOS.livingRoom]

export function VfSchools() {
  return (
    <section aria-labelledby="vf-schools" className="bg-paper text-ink">
      <div className="mx-auto max-w-[1600px] px-5 py-24 lg:px-10 lg:py-32">
        <div className="flex items-end justify-between gap-6">
          <h2 id="vf-schools" className="text-4xl font-semibold tracking-[-0.03em] sm:text-6xl">Start with your school.</h2>
          <Link href="/schools" className="hidden items-center gap-2 text-sm text-ink-muted hover:text-ink sm:inline-flex">All school guides <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <ul className="no-scrollbar -mx-5 mt-12 flex snap-x gap-4 overflow-x-auto px-5 lg:mx-0 lg:grid lg:grid-cols-5 lg:px-0">
          {Object.entries(SCHOOLS).map(([slug, s], i) => (
            <li key={slug} className="w-[72vw] shrink-0 snap-start sm:w-[44vw] lg:w-auto">
              <Link href={`/schools/${slug}`} className="group relative block aspect-[3/4] overflow-hidden rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-campus">
                <Image src={SCHOOL_PHOTOS[i]} alt="" fill sizes="(min-width: 1024px) 20vw, 72vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-[#fff]">
                  <p className="text-4xl font-semibold tracking-tight">{s.code}</p>
                  <p className="mt-1 text-sm text-white/75">{s.areas.join(' · ')}</p>
                  <p className="mt-3 flex items-center justify-between font-label text-xs text-white/70">
                    {s.averageRent}
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function VfListers() {
  return (
    <section aria-labelledby="vf-listers" className="relative overflow-hidden text-[#fff]">
      <Image src={PHOTOS.compound} alt="" fill sizes="100vw" className="object-cover" />
      <div className="absolute inset-0 bg-black/70" />
      <div className="relative mx-auto grid max-w-[1600px] gap-10 px-5 py-28 lg:grid-cols-2 lg:items-end lg:px-10 lg:py-40">
        <div>
          <p className="font-label text-xs uppercase tracking-[0.12em] text-white/60">For landlords and agents</p>
          <h2 id="vf-listers" className="mt-4 text-4xl font-semibold leading-[1.02] tracking-[-0.03em] sm:text-6xl">Show students the real place.</h2>
          <p className="mt-5 max-w-md text-lg text-white/75">Present rooms with photos, 360° and exact fees. Get serious enquiries and track every viewing.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
          <ListPropertyLink className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-medium text-black hover:bg-white/90">
            Create lister account <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </ListPropertyLink>
          <Link href="/listings" className="inline-flex items-center justify-center rounded-full border border-white/40 px-6 py-3.5 text-sm font-medium hover:bg-white/10">See the student view</Link>
        </div>
      </div>
    </section>
  )
}

export function VfFooter() {
  return (
    <footer className="border-t border-line bg-paper text-ink">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-10 px-5 py-14 lg:flex-row lg:justify-between lg:px-10">
        <div>
          <p className="text-2xl font-semibold tracking-tight">Find your space before you arrive.</p>
          <Link href="/listings" className="mt-4 inline-flex items-center gap-2 text-sm text-campus hover:underline">Find a room near your school <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="grid grid-cols-2 gap-x-16 gap-y-3 text-sm sm:grid-cols-3">
          <Link href="/listings" className="text-ink-muted hover:text-ink">Find rooms</Link>
          <Link href="/schools" className="text-ink-muted hover:text-ink">School guides</Link>
          <Link href="/signup" className="text-ink-muted hover:text-ink">Sign up</Link>
          <Link href="/login" className="text-ink-muted hover:text-ink">Log in</Link>
          <Link href="/privacy" className="text-ink-muted hover:text-ink">Privacy</Link>
          {Object.entries(SCHOOLS).map(([slug, s]) => (
            <Link key={slug} href={`/schools/${slug}`} className="text-ink-muted hover:text-ink">{s.code}</Link>
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-[1600px] border-t border-line px-5 py-6 pb-24 font-label text-[11px] uppercase tracking-[0.12em] text-ink-muted md:pb-6 lg:px-10">© 2026 Spacia</div>
    </footer>
  )
}
