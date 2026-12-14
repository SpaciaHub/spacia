import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import RooflinePage from '@/components/roofline/RooflinePage'
import { SCHOOLS, type SchoolSlug } from '@/lib/schools'

const entries = Object.entries(SCHOOLS) as [SchoolSlug, (typeof SCHOOLS)[SchoolSlug]][]

// School index: one ruled row per campus, with where students live and what rent usually costs.
export default function SchoolsPage() {
  return (
    <RooflinePage
      wide
      eyebrow="School guides"
      title="Start with your school."
      description="Each guide covers the areas students live in, the gates they use and what rent usually costs. Then see the rooms near it."
    >
      <ul className="rp-schools">
        {entries.map(([slug, school], index) => (
          <li key={slug}>
            <Link href={`/schools/${slug}`} className="rp-school">
              <span className="rp-label">{String(index + 1).padStart(2, '0')}</span>
              <span className="min-w-0">
                <span className="rp-school-code block">{school.code}</span>
                <span className="rp-school-areas block lg:hidden">{school.name}</span>
              </span>
              <span className="hidden min-w-0 lg:block">
                <span className="rp-school-name block">{school.name}</span>
                <span className="rp-school-areas block">{school.areas.join(' · ')}</span>
              </span>
              <span className="rp-school-rent">{school.averageRent}</span>
              <ArrowUpRight className="rp-school-arrow h-5 w-5" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-[15px] text-ink-muted">
        Your school isn&apos;t here yet? <Link href="/listings" className="rp-link">Search all rooms</Link>
      </p>
    </RooflinePage>
  )
}
