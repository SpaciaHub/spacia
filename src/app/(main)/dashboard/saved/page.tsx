'use client'

import { photoEvidence } from '@/lib/photoEvidence'
import { useTabData } from '@/lib/useTabData'

import { useState } from 'react'
import Link from 'next/link'
import RequireAuth from '@/components/auth/RequireAuth'
import DashboardShell from '@/components/dashboard/DashboardShell'
import RefreshNotice from '@/components/dashboard/RefreshNotice'
import { RpSection } from '@/components/roofline/RooflinePage'
import '@/components/roofline/roofline.css'
import type { ListingData } from '@/components/listings/ListingCard'
import SfListingCard, { SfCardSkeleton } from '@/components/listings/sf/SfListingCard'

interface ComparableListing extends ListingData {
  bathroom_type?: string
  furnishing?: string
  gender_policy?: string
  rooms_available?: number
  amenities?: string[]
}

const LISTER_LABELS: Record<string, string> = {
  direct_owner: 'Direct owner',
  landlord: 'Landlord',
  agent: 'Agent',
}

const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

function formatPrice(value: number) {
  return `₦${value.toLocaleString('en-NG')}`
}

function SavedContent() {
  const { data, isLoading: loading, error, isValidating, mutate } = useTabData<{ listings: ComparableListing[] }>('saved')
  const listings = data?.listings ?? []
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const selectedListings = selectedIds
    .map((id) => listings.find((listing) => listing._id === id))
    .filter((listing): listing is ComparableListing => Boolean(listing))

  function toggleCompare(id: string) {
    setSelectedIds((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id)
      if (current.length >= 3) return current
      return [...current, id]
    })
  }

  // Lowest total and shortest walk get a green mark, so the comparison reads at a glance.
  const totals = selectedListings.map((item) => item.total_move_in_cost ?? item.price_per_year)
  const walks = selectedListings.map((item) => item.distance_minutes)
  const minTotal = Math.min(...totals)
  const minWalk = Math.min(...walks)

  const comparisonRows: { label: string; values: string[]; best?: boolean[] }[] = [
    { label: 'Total move-in', values: totals.map(formatPrice), best: totals.map((t) => t === minTotal) },
    { label: 'Rent', values: selectedListings.map((item) => `${formatPrice(item.price_per_year)} / year`) },
    { label: 'Walk to gate', values: walks.map((w) => `${w} min`), best: walks.map((w) => w === minWalk) },
    { label: 'Nearest gate', values: selectedListings.map((item) => item.nearest_gate ?? item.nearest_university) },
    { label: 'Transport', values: selectedListings.map((item) => item.transport_cost ? formatPrice(item.transport_cost) : 'Not stated') },
    { label: 'Type', values: selectedListings.map((item) => TYPE_LABELS[item.property_type] ?? item.property_type) },
    { label: 'Lister', values: selectedListings.map((item) => item.lister_type ? LISTER_LABELS[item.lister_type] : 'Not stated') },
    { label: 'Verified', values: selectedListings.map((item) => item.landlord_id?.verification_status === 'verified' ? 'Yes' : 'No') },
    { label: 'AI detections', values: selectedListings.map(item => item.ai_proof?.evidence?.length ? photoEvidence(item).size + ' of 6' : 'Not checked') },
    { label: '360° tour', values: selectedListings.map((item) => item.tour_photos?.length || item.has_360_tour ? 'Yes' : 'No') },
    { label: 'Furnishing', values: selectedListings.map((item) => item.furnishing ? item.furnishing.replace('_', '-').replace(/^./, (c) => c.toUpperCase()) : 'Not stated') },
    { label: 'Rooms left', values: selectedListings.map((item) => String(item.rooms_available ?? 'Not stated')) },
    { label: 'Amenities', values: selectedListings.map((item) => item.amenities?.length ? item.amenities.slice(0, 4).join(', ') : 'Not stated') },
  ]

  const description = loading || error
    ? 'Rooms you bookmarked.'
    : listings.length === 0
      ? 'Rooms you bookmark show up here.'
      : selectedListings.length >= 2
        ? <>Comparing <b>{selectedListings.length} rooms</b>. Lowest total and shortest walk are marked in green.</>
        : <>Tick <b>two or three</b> rooms to compare them side by side.</>

  return (
    <DashboardShell
      title="Saved"
      description={description}
      actions={selectedIds.length > 0 ? <button type="button" onClick={() => setSelectedIds([])} className="db-btn-ghost">Clear comparison</button> : <Link href="/listings" className="db-btn">Find rooms</Link>}
    >
      <RefreshNotice subject="saved rooms" error={error} busy={isValidating} retry={mutate} />
      {loading ? (
        <div className="rp-grid" style={{ marginTop: 0 }}>{[1, 2, 3].map((i) => <SfCardSkeleton key={i} />)}</div>
      ) : listings.length === 0 ? error ? null : (
        <div className="rp-empty">
          <p className="rp-empty-t">Nothing saved yet.</p>
          <p className="rp-empty-s">Tap the bookmark on any room to keep it here and compare it with others.</p>
          <Link href="/listings" className="db-btn">Browse rooms</Link>
        </div>
      ) : (
        <>
          {selectedListings.length >= 2 && (
            <RpSection label="Side by side" count={selectedListings.length} className="mb-14">
              <div className="rp-table-wrap">
                <table className="rp-table">
                  <thead>
                    <tr>
                      <th scope="col"><span className="sr-only">Detail</span></th>
                      {selectedListings.map((listing) => (
                        <th key={listing._id} scope="col">
                          <Link href={`/listings/${listing._id}`}>{listing.title}</Link>
                          <small>{listing.address.split(',')[0]}</small>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonRows.map((row) => (
                      <tr key={row.label}>
                        <th scope="row">{row.label}</th>
                        {row.values.map((value, index) => (
                          <td key={`${row.label}-${selectedListings[index]._id}`} className={`${row.best?.[index] && selectedListings.length > 1 ? 'best' : ''}`}>{value}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </RpSection>
          )}

          <RpSection label="Saved rooms" count={listings.length} link={<span className="rp-muted">{selectedIds.length} of 3 picked</span>}>
            <div className="rp-grid">
              {listings.map((listing, index) => {
                const selected = selectedIds.includes(listing._id)
                const disabled = !selected && selectedIds.length >= 3
                return (
                  <div key={listing._id}>
                    <SfListingCard listing={listing} index={index} initialSaved={true} />
                    <div className="rp-pick">
                      <button type="button" onClick={() => toggleCompare(listing._id)} disabled={disabled} aria-pressed={selected} className={`rp-act ${selected ? 'sig' : disabled ? 'quiet' : ''}`} style={disabled ? { cursor: 'not-allowed' } : undefined}>
                        <span className={`rp-box ${selected ? 'on' : ''}`} aria-hidden="true" />
                        {selected ? 'Comparing' : disabled ? 'Three picked' : 'Compare'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </RpSection>
        </>
      )}
    </DashboardShell>
  )
}

export default function SavedPage() {
  return (
    <RequireAuth role="student">
      <SavedContent />
    </RequireAuth>
  )
}
