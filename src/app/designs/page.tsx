import Link from 'next/link'

const DESIGNS = [
  { href: '/designs/original', name: 'Original: Editorial', note: 'The previous homepage. Paper and ink, floor plan to photo, cost receipt.' },
  { href: '/designs/viewfinder', name: 'A. Viewfinder', note: 'Cinematic and dark. The room fills the screen; switch between photos, 360°, plan and map.' },
  { href: '/designs/wayfinder', name: 'B. Wayfinder', note: 'Transit signage. A walking map, a rooms board, a fare table and school lines.' },
  { href: '/designs/open-house', name: 'C. Open House', note: 'Warm and friendly. A real listing on a phone is the hero; written for students and parents.' },
  { href: '/designs/moment', name: 'D. Moment', note: 'Bold and dark. A 3D spiral of real rooms you can spin, one orange accent, and a room you can inspect four ways.' },
  { href: '/designs/sub-final', name: 'E. Sub-final (now the homepage)', note: 'The parts you kept: the Moment room spiral, the Open House phone between two rooms, the Viewfinder walk to campus, and the move-in receipt.' },
]

// Index of landing page directions to compare. Not linked from the site.
export default function DesignsIndex() {
  return (
    <main className="min-h-screen bg-[#f4f2ec] px-6 py-16 text-[#141412]">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-4xl font-semibold tracking-tight">Spacia landing page directions</h1>
        <p className="mt-3 text-[#5c5850]">Open each one on desktop and on your phone, then pick one to take forward.</p>
        <ul className="mt-10 divide-y divide-[#141412]/15 border-y border-[#141412]/15">
          {DESIGNS.map((d) => (
            <li key={d.href}>
              <Link href={d.href} className="flex items-baseline justify-between gap-6 py-5 hover:text-[#1e5a3e]">
                <span>
                  <span className="block text-xl font-semibold">{d.name}</span>
                  <span className="mt-1 block text-[#5c5850]">{d.note}</span>
                </span>
                <span className="shrink-0 font-mono text-sm">{d.href}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
