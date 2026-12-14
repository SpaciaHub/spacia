'use client'

import { use, useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { api } from '@/lib/api'
import type { ListingData } from '@/components/listings/ListingCard'
import SfListingCard, { SfCardSkeleton } from '@/components/listings/sf/SfListingCard'
import RooflinePage, { RpSection } from '@/components/roofline/RooflinePage'
import { PHOTOS } from '@/components/landing/content'
import { SCHOOLS, SchoolSlug } from '@/lib/schools'

const SCHOOL_PHOTOS: Record<SchoolSlug, string> = {
  unilag: PHOTOS.bedroom,
  ui: PHOTOS.compound,
  abu: PHOTOS.sharedRoom,
  oau: PHOTOS.twinRoom,
  unn: PHOTOS.livingRoom,
}

export default function SchoolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const school = SCHOOLS[slug as SchoolSlug]
  const [listings, setListings] = useState<ListingData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!school) return
    api.listings.getAll({ university: school.code, limit: '6' })
      .then((data) => setListings((data as { listings: ListingData[] }).listings))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [school])

  if (!school) {
    return (
      <RooflinePage
        back={{ href: '/schools', label: 'All schools' }}
        eyebrow="School guides"
        title="We don't have that school yet."
        description="We are adding campuses one at a time. Pick one of the schools we cover, or search all rooms."
        actions={<Link href="/schools" className="db-btn">See schools</Link>}
      />
    )
  }

  const facts = [
    { label: 'Where students live', value: school.areas.join(' · ') },
    { label: 'Campus gates', value: school.gates.join(' · ') },
    { label: 'Typical rent', value: school.averageRent },
  ]

  return (
    <RooflinePage
      wide
      back={{ href: '/schools', label: 'All schools' }}
      eyebrow={<>{school.code} <span>· {school.city}</span></>}
      title={<>Living near {school.code}.</>}
      description={<>Rooms near the {school.name} with the <b>real move-in cost</b>, the nearest gate and who is behind each listing, before you travel.</>}
      actions={<Link href={`/listings?university=${school.code}`} className="db-btn">All {school.code} rooms</Link>}
    >
      <div className="rp-guide-hero photo-grain">
        <Image src={SCHOOL_PHOTOS[slug as SchoolSlug]} alt={`A student room near ${school.code}`} fill priority sizes="(min-width: 1320px) 1240px, 100vw" className="object-cover" />
      </div>

      <dl className="rp-facts">
        {facts.map((f) => (
          <div key={f.label} className="border-t border-line pt-4">
            <dt className="rp-label">{f.label}</dt>
            <dd className="rp-fact-v">{f.value}</dd>
          </div>
        ))}
      </dl>

      <RpSection
        label="Rooms near campus"
        count={loading ? undefined : listings.length}
        link={<Link href={`/listings?university=${school.code}`}>See all</Link>}
        className="mt-16"
      >
        {loading ? (
          <div className="rp-grid">{Array.from({ length: 3 }).map((_, i) => <SfCardSkeleton key={i} />)}</div>
        ) : listings.length > 0 ? (
          <div className="rp-grid">
            {listings.map((listing, i) => <SfListingCard key={listing._id} listing={listing} index={i} />)}
          </div>
        ) : (
          <div className="rp-empty">
            <p className="rp-empty-t">No live {school.code} rooms yet.</p>
            <p className="rp-empty-s">We are onboarding landlords and agents around this campus. Browsing is open to everyone; messaging and viewings need an account.</p>
          </div>
        )}
      </RpSection>
    </RooflinePage>
  )
}
