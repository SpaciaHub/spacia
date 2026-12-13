import Link from 'next/link'

// Film grain over the whole page, and a half-circle "Browse rooms" tab on the right edge.
export default function SfAtmosphere() {
  return (
    <>
      <div aria-hidden="true" className="sf-grain pointer-events-none fixed inset-0 z-[60]" />
      <Link
        href="/listings"
        className="sf-edge group fixed right-0 top-1/2 z-40 hidden h-44 w-[88px] -translate-y-1/2 items-center justify-end overflow-hidden lg:flex"
      >
        <span className="absolute left-0 top-0 h-44 w-44 rounded-full border border-line bg-paper/60 backdrop-blur-md transition-colors duration-300 group-hover:border-[var(--mo-signal)] group-hover:bg-[var(--mo-signal)]" />
        <span className="relative mr-7 font-label text-[10px] uppercase tracking-[0.18em] text-ink transition-colors group-hover:text-[var(--mo-on-signal)] [writing-mode:vertical-rl]">
          Browse rooms
        </span>
      </Link>
    </>
  )
}
