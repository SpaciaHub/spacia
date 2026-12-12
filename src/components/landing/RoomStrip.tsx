import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import RevealLines, { Em } from './RevealLines'
import { SAMPLE_ROOMS } from './content'

export default function RoomStrip() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto max-w-[1440px] px-4 pt-20 sm:px-6 lg:px-10 lg:pt-28">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-label text-[11px] uppercase tracking-[0.08em] text-ink-muted">[03] Near campus</p>
            <RevealLines
              className="mt-4 font-display text-[clamp(2.5rem,4.6vw,4.75rem)] font-medium leading-[0.95] tracking-[-0.04em] text-ink"
              lines={['Rooms you can', <span key="em"><Em>actually</Em> see</span>, 'from home.']}
            />
          </div>
          <Link href="/listings" className="inline-flex items-center gap-2 self-start font-label text-[11px] uppercase tracking-[0.08em] text-campus underline underline-offset-4 lg:self-end">
            Browse all rooms <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="mt-10 border-y border-line">
        <ul className="mx-auto flex max-w-[1440px] snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] lg:grid lg:grid-cols-5 lg:overflow-visible [&::-webkit-scrollbar]:hidden">
          {SAMPLE_ROOMS.map((room, index) => (
            <li key={`${room.area}-${index}`} className="w-[78vw] shrink-0 snap-start border-r border-line last:border-r-0 sm:w-[44vw] lg:w-auto">
              <Link href="/listings" className="group block p-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-campus sm:p-4">
                <div className="photo-grain relative aspect-[4/5] overflow-hidden bg-paper-2">
                  <Image
                    src={room.photo}
                    alt={`${room.type} in ${room.area}`}
                    fill
                    sizes="(min-width: 1024px) 20vw, (min-width: 640px) 44vw, 78vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <p className="mt-3 flex flex-wrap gap-x-2 font-label text-[11px] uppercase tracking-[0.06em] text-ink-muted">
                  <span className="text-ink">{String(index + 1).padStart(2, '0')}</span>
                  <span>{room.area}</span>
                  <span aria-hidden="true">·</span>
                  <span>{room.type}</span>
                </p>
                <p className="mt-1 flex items-baseline justify-between font-label text-[11px] uppercase tracking-[0.06em]">
                  <span className="text-ink">{room.price}</span>
                  <span className="text-ink-muted">{room.walk} walk</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <p className="mx-auto max-w-[1440px] px-4 py-3 font-label text-[10px] uppercase tracking-[0.08em] text-ink-muted sm:px-6 lg:px-10">
        [Sample rooms] Illustrative prices. Live listings are on the browse page.
      </p>
    </section>
  )
}
