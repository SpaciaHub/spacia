import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, BedDouble, CookingPot, DoorOpen, Droplets, ShowerHead, Zap } from 'lucide-react'
import { PHOTOS, SAMPLE_RECEIPT, SAMPLE_ROOMS, formatNaira } from '@/components/landing/content'
import { SCHOOLS } from '@/lib/schools'
import ListPropertyLink from '../shared/ListPropertyLink'
import TourLauncher from '../shared/TourLauncher'

const h2 = 'text-[44px] font-extrabold uppercase leading-[0.9] [font-stretch:72%] sm:text-7xl'

export function WfBoard() {
  return (
    <section aria-labelledby="wf-board" className="border-b-2 border-ink">
      <div className="mx-auto max-w-[1440px] px-5 py-16 lg:px-10 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 id="wf-board" className={h2}>Rooms near Gate 2</h2>
          <p className="font-label text-xs font-semibold uppercase tracking-wider text-ink-muted">Sample board · UNILAG</p>
        </div>
        <div className="mt-10 overflow-hidden bg-[var(--wf-board)] font-label text-[#f5c518]">
          <div className="hidden grid-cols-[48px_1.2fr_1.4fr_1fr_0.8fr_1fr_40px] gap-4 border-b border-white/15 px-5 py-3 text-[11px] uppercase tracking-[0.14em] text-white/55 md:grid">
            <span>No.</span><span>Area</span><span>Type</span><span>Rent / yr</span><span>Walk</span><span>Media</span><span />
          </div>
          <ul>
            {SAMPLE_ROOMS.map((r, i) => (
              <li key={i} className="border-b border-white/10 last:border-0">
                <Link href="/listings" className="group grid grid-cols-[40px_1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-4 hover:bg-white/5 md:grid-cols-[48px_1.2fr_1.4fr_1fr_0.8fr_1fr_40px]">
                  <span className="text-lg text-white/70">0{i + 1}</span>
                  <span className="text-lg font-semibold uppercase md:text-xl">{r.area}</span>
                  <span className="text-right text-lg md:hidden">{r.price}</span>
                  <span className="col-start-2 text-sm uppercase text-white/80 md:col-start-auto md:text-xl md:text-[#f5c518]">{r.type}</span>
                  <span className="hidden text-xl md:block">{r.price}</span>
                  <span className="col-start-3 text-right text-sm text-white/80 md:col-start-auto md:text-left md:text-xl md:text-[#f5c518]">{r.walk}</span>
                  <span className="hidden text-sm text-white/70 md:block">PHOTOS · 360°</span>
                  <ArrowRight className="hidden h-5 w-5 text-white/50 transition-transform group-hover:translate-x-1 group-hover:text-[#f5c518] md:block" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

const SIGNS = [
  { label: 'Water source', icon: Droplets },
  { label: 'Prepaid meter', icon: Zap },
  { label: 'Entrance & gate', icon: DoorOpen },
  { label: 'Bathroom', icon: ShowerHead },
  { label: 'Kitchen', icon: CookingPot },
  { label: 'Bedroom', icon: BedDouble },
]

export function WfProof() {
  return (
    <section aria-labelledby="wf-proof" className="border-b-2 border-ink bg-paper-2">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-16 lg:grid-cols-[1fr_1.3fr] lg:px-10 lg:py-24">
        <div>
          <h2 id="wf-proof" className={h2}>Checked before it&rsquo;s listed.</h2>
          <p className="mt-6 max-w-md text-lg">Each verified listing shows a photo of these six things. Listings without proof are marked, so you always know.</p>
          <div className="relative mt-8 aspect-[16/10] overflow-hidden border-2 border-ink">
            <Image src={PHOTOS.livingRoom} alt="Sample room" fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" />
            <TourLauncher className="absolute bottom-3 left-3 bg-keke px-4 py-2 text-sm font-bold text-[#111211] hover:brightness-95">▶ Sample 360° tour</TourLauncher>
          </div>
        </div>
        <ul className="grid grid-cols-2 gap-3 self-start sm:grid-cols-3">
          {SIGNS.map(({ label, icon: Icon }, i) => (
            <li key={label} className="flex aspect-square flex-col justify-between bg-[var(--wf-board)] p-4 text-[#fff] sm:p-5">
              <div className="flex items-start justify-between">
                <Icon className="h-10 w-10 sm:h-14 sm:w-14" strokeWidth={1.75} aria-hidden="true" />
                <span className="font-label text-xs text-white/50">0{i + 1}</span>
              </div>
              <div>
                <p className="text-lg font-bold leading-tight sm:text-xl">{label}</p>
                <p className="mt-2 inline-flex items-center gap-1.5 bg-[#1e7a4c] px-2 py-0.5 font-label text-[11px] font-semibold uppercase">✓ Photo proof</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

export function WfFare() {
  const total = SAMPLE_RECEIPT.lines.reduce((s, l) => s + l.amount, 0)
  return (
    <section aria-labelledby="wf-fare" className="border-b-2 border-ink">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-16 lg:grid-cols-2 lg:px-10 lg:py-24">
        <div>
          <h2 id="wf-fare" className={h2}>The whole fare. No surprise fees.</h2>
          <p className="mt-6 max-w-md text-lg">Every naira you pay before you move in, listed before you call anyone.</p>
        </div>
        <div className="border-2 border-ink">
          <div className="flex items-center justify-between bg-ink px-5 py-3 text-paper">
            <p className="font-label text-xs font-semibold uppercase tracking-wider">Fare table · {SAMPLE_RECEIPT.title}</p>
            <p className="font-label text-[10px] uppercase tracking-wider opacity-70">Sample</p>
          </div>
          <dl className="font-label">
            {SAMPLE_RECEIPT.lines.map((l) => (
              <div key={l.label} className="flex items-baseline gap-3 border-b border-line px-5 py-3.5">
                <dt>{l.label}</dt>
                <span className="flex-1 border-b-2 border-dotted border-ink/30" aria-hidden="true" />
                <dd className={l.amount ? 'font-semibold' : 'text-ink-muted'}>{formatNaira(l.amount)}</dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center justify-between bg-keke px-5 py-5 text-[#111211]">
            <p className="font-label text-xs font-bold uppercase tracking-wider">Total before move-in</p>
            <p className="text-3xl font-extrabold [font-stretch:80%] sm:text-4xl">{formatNaira(total)}</p>
          </div>
        </div>
      </div>
    </section>
  )
}

const LINE_COLORS = ['#1e7a4c', '#2f5fd0', '#d9480f', '#8a3ffc', '#b8860b']

export function WfLines() {
  return (
    <section aria-labelledby="wf-lines" className="border-b-2 border-ink">
      <div className="mx-auto max-w-[1440px] px-5 py-16 lg:px-10 lg:py-24">
        <h2 id="wf-lines" className={h2}>Pick your line.</h2>
        <p className="mt-4 max-w-md text-lg">Each school guide follows the areas students actually live in.</p>
        <ul className="mt-12 flex flex-col gap-2">
          {Object.entries(SCHOOLS).map(([slug, s], i) => (
            <li key={slug}>
              <Link href={`/schools/${slug}`} className="group grid items-center gap-4 py-4 sm:grid-cols-[140px_1fr_auto] focus-visible:outline-2 focus-visible:outline-campus">
                <span className="inline-flex w-fit items-center justify-center px-3 py-1.5 text-2xl font-extrabold text-[#fff] [font-stretch:80%]" style={{ background: LINE_COLORS[i] }}>
                  {s.code}
                </span>
                <span className="no-scrollbar relative flex items-center overflow-x-auto">
                  <span className="absolute left-0 right-0 top-1/2 h-1.5 -translate-y-1/2" style={{ background: LINE_COLORS[i] }} aria-hidden="true" />
                  {s.areas.map((a) => (
                    <span key={a} className="relative z-10 flex shrink-0 items-center gap-2 pr-3 sm:basis-1/4">
                      <span className="h-5 w-5 shrink-0 rounded-full border-4 bg-paper" style={{ borderColor: LINE_COLORS[i] }} aria-hidden="true" />
                      <span className="whitespace-nowrap bg-paper pr-2 text-sm font-semibold sm:text-base">{a}</span>
                    </span>
                  ))}
                </span>
                <span className="flex items-center justify-between gap-4 font-label text-sm sm:justify-end">
                  {s.averageRent}
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

const STEPS = [
  { t: 'Search by school', b: 'Choose your school and see rooms by area and walking time.' },
  { t: 'Check cost and proof', b: 'Look inside in 360°, read every fee, check the proof photos.' },
  { t: 'Book a viewing', b: 'Request a time with the verified agent and track it.' },
]

export function WfSteps() {
  return (
    <section aria-label="How it works" className="border-b-2 border-ink">
      <ol className="mx-auto grid max-w-[1440px] md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.t} className="border-ink px-5 py-10 md:border-r-2 md:last:border-r-0 lg:px-10 lg:py-14 [&:not(:last-child)]:border-b-2 md:[&:not(:last-child)]:border-b-0">
            <span className="inline-flex h-12 w-12 items-center justify-center bg-ink text-2xl font-extrabold text-paper">{i + 1}</span>
            <h3 className="mt-6 text-3xl font-extrabold uppercase [font-stretch:75%]">{s.t} →</h3>
            <p className="mt-3 max-w-xs text-ink-muted">{s.b}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function WfListers() {
  return (
    <section aria-labelledby="wf-listers" className="bg-keke text-[#111211]">
      <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-16 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:px-10 lg:py-24">
        <div>
          <p className="font-label text-xs font-semibold uppercase tracking-wider">For landlords and agents</p>
          <h2 id="wf-listers" className="mt-4 text-[44px] font-extrabold uppercase leading-[0.9] [font-stretch:72%] sm:text-7xl">Put your rooms on the map.</h2>
          <p className="mt-5 max-w-md text-lg">Show students the real place with photos, 360° and exact fees. Get serious enquiries and track viewings.</p>
        </div>
        <div className="flex flex-col gap-3">
          <ListPropertyLink className="flex items-center justify-between bg-[#111211] px-6 py-4 font-bold text-[#fff] hover:bg-[#000]">Create lister account <ArrowRight className="h-5 w-5" aria-hidden="true" /></ListPropertyLink>
          <Link href="/listings" className="flex items-center justify-between border-2 border-[#111211] px-6 py-4 font-bold hover:bg-black/5">See the student view <ArrowRight className="h-5 w-5" aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  )
}

export function WfFooter() {
  return (
    <footer className="bg-[var(--wf-board)] text-[#fff]">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-14 md:grid-cols-[1.5fr_1fr_1fr] lg:px-10">
        <p className="text-3xl font-extrabold uppercase leading-[0.95] [font-stretch:75%]">Find your space<br />before you arrive.</p>
        <nav aria-label="Footer" className="flex flex-col gap-2 text-sm">
          <Link href="/listings" className="hover:text-[#f5c518]">Find rooms</Link>
          <Link href="/schools" className="hover:text-[#f5c518]">School guides</Link>
          <Link href="/signup" className="hover:text-[#f5c518]">Sign up</Link>
          <Link href="/login" className="hover:text-[#f5c518]">Log in</Link>
          <Link href="/privacy" className="hover:text-[#f5c518]">Privacy</Link>
        </nav>
        <nav aria-label="School guides" className="flex flex-wrap content-start gap-2">
          {Object.entries(SCHOOLS).map(([slug, s], i) => (
            <Link key={slug} href={`/schools/${slug}`} className="px-2 py-1 text-sm font-bold" style={{ background: LINE_COLORS[i] }}>{s.code}</Link>
          ))}
        </nav>
      </div>
      <p className="border-t border-white/15 px-5 py-5 font-label text-[11px] uppercase tracking-wider text-white/55 lg:px-10">© 2026 Spacia</p>
    </footer>
  )
}
