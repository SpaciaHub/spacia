import Link from 'next/link'

// Floating switcher for comparing dashboard layouts while one is being picked. Only the trial pages show it;
// the roofline dashboard at /dashboard is unchanged.
const LAYOUTS = [
  { key: 'roofline', href: '/dashboard', label: 'Roofline' },
  { key: 'split', href: '/dashboard/split', label: 'Split view' },
  { key: 'map', href: '/dashboard/map', label: 'Map room' },
] as const

export default function LayoutSwitch({ current }: { current: (typeof LAYOUTS)[number]['key'] }) {
  return (
    <nav aria-label="Dashboard layouts" className="tr-switch">
      <span>Layout</span>
      {LAYOUTS.map((layout) => (
        <Link key={layout.key} href={layout.href} aria-current={layout.key === current ? 'page' : undefined}>
          {layout.label}
        </Link>
      ))}
    </nav>
  )
}
