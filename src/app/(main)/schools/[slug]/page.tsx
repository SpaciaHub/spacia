'use client'

import { use } from 'react'
import useSWR from 'swr'
import SchoolInterest from '@/components/SchoolInterest'
import Link from 'next/link'
import { api } from '@/lib/api'
import type { ListingData } from '@/components/listings/ListingCard'
import SfListingCard, { SfCardSkeleton } from '@/components/listings/sf/SfListingCard'
import RooflinePage, { RpSection } from '@/components/roofline/RooflinePage'
import { useDirectory } from '@/lib/directory'

export default function SchoolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const { schools, error, isLoading, mutate } = useDirectory()
  const school = schools.find(s => s.code.toLowerCase() === slug.toLowerCase())
  const { data, isLoading: loading, error: roomsError, mutate: retry } = useSWR(
    school ? ['campus-rooms', school.code] : null,
    ([, code]) => api.listings.getAll({ university: code, limit: '6', live_only: 'true' }) as Promise<{ listings: ListingData[]; total: number }>
  )
  const listings = data?.listings ?? []
  if (isLoading) return <p role="status" className="p-10">Loading school...</p>
  if (error) return <button className="db-btn m-10" onClick={() => mutate()}>Retry loading school</button>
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

  const rent = (value: number) => '₦' + value.toLocaleString('en-NG')
  const facts = [
    { label: 'Where students live', value: school.areas.join(' · ') },
    { label: 'Campus gates', value: school.gates.join(' · ') },
    { label: 'Listed rent per year', value: school.low ? rent(school.low) + (school.low === school.high ? '' : ' to ' + rent(school.high)) : '' },
  ].filter(f => f.value)

  return (
    <RooflinePage
      wide
      back={{ href: '/schools', label: 'All schools' }}
      eyebrow={<>{school.code} <span>· {school.city || school.kind}</span></>}
      title={<>Living near {school.code}.</>}
      description={school.name}
      actions={<Link href={`/listings?university=${school.code}`} className="db-btn">All {school.code} rooms</Link>}
    >
      {!!facts.length && <dl className="rp-facts">
        {facts.map((f) => (
          <div key={f.label} className="border-t border-line pt-4">
            <dt className="rp-label">{f.label}</dt>
            <dd className="rp-fact-v">{f.value}</dd>
          </div>
        ))}
      </dl>}

      <RpSection
        label="Rooms near campus"
        count={data?.total}
        link={<Link href={`/listings?university=${school.code}`}>See all</Link>}
        className="mt-16"
      >
        {roomsError ? <button onClick={() => retry()}>Retry loading rooms</button> : loading ? (
          <div className="rp-grid">{Array.from({ length: 3 }).map((_, i) => <SfCardSkeleton key={i} />)}</div>
        ) : listings.length > 0 ? (
          <div className="rp-grid">
            {listings.map((listing, i) => <SfListingCard key={listing._id} listing={listing} index={i} />)}
          </div>
        ) : (
          <div className="rp-empty">
            <p className="rp-empty-t">No live {school.code} rooms yet.</p>
            <SchoolInterest code={school.code} />
          </div>
        )}
      </RpSection>
    </RooflinePage>
  )
}
