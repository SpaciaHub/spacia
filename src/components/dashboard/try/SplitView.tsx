'use client'

import Link from 'next/link'
import { useState } from 'react'
import SfRoute from '@/components/listings/sf/SfRoute'
import { greeting, todayLabel } from '@/components/dashboard/RooflineHome'
import LayoutSwitch from './LayoutSwitch'
import { FootStrip, MessageRows, PayNowButton, Photo, Skeleton } from './parts'
import { areaOf, dayParts, formatWhen, isStale, money, TYPE_LABELS, useOverview, type Overview, type Place } from './overview-data'
import './try.css'

// Trial layout "Split view": the room you see next fills the left half, full height; your week sits on the right.
// Landlords and agents see the listing with the most viewing requests on the left, and their queue on the right.

interface Hero {
  place: Place
  eyebrow: string
  tone: 'tr-ok' | 'tr-wait' | 'tr-sig'
  meta: string
  actions: { href: string; label: string; primary?: boolean }[]
}

function walk(place: Place) {
  if (place.distance_minutes === undefined) return ''
  return `${place.distance_minutes} min to ${place.nearest_gate || 'the gate'}`
}

function Stage({ hero, loading, empty }: { hero: Hero | null; loading: boolean; empty: React.ReactNode }) {
  const [mode, setMode] = useState<'photos' | 'map'>('photos')
  const [index, setIndex] = useState(0)

  if (!hero) {
    return (
      <section className="tr-stage" aria-label="Up next">
        {loading ? null : (
          <>
            <div className="tr-stage-media tr-stage-quiet">
              <Photo src="/images/rooms/compound.jpg" alt="" />
            </div>
            <div className="tr-card">{empty}</div>
          </>
        )}
      </section>
    )
  }

  const { place } = hero
  const photos = place.photos ?? []
  const at = photos.length ? index % photos.length : 0
  const canMap = place.distance_minutes !== undefined
  const showMap = mode === 'map' && canMap
  const area = areaOf(place.address)

  return (
    <section className="tr-stage" aria-label="Up next">
      <div className="tr-stage-media">
        {showMap ? (
          <SfRoute
            minutes={place.distance_minutes ?? 10}
            gate={place.nearest_gate || `${place.nearest_university || 'campus'} gate`}
            university={place.nearest_university || 'Campus'}
            area={area || 'the room'}
            className="h-full w-full"
          />
        ) : (
          <Photo src={photos[at]} alt={`${place.title}, photo ${at + 1} of ${photos.length || 1}`} />
        )}
      </div>

      <div className="tr-stage-top">
        <div className="tr-tabs" role="group" aria-label="What to show">
          <button type="button" aria-pressed={!showMap} onClick={() => setMode('photos')}>Photos</button>
          {canMap ? <button type="button" aria-pressed={showMap} onClick={() => setMode('map')}>Walk</button> : null}
          {place.has_360_tour ? <Link href={`/listings/${place._id}`}>360° tour</Link> : null}
          {place.video_url ? <Link href={`/listings/${place._id}`}>Video</Link> : null}
        </div>
        {!showMap && photos.length > 1 ? <span className="tr-count">{at + 1} / {photos.length}</span> : null}
      </div>

      {!showMap && photos.length > 1 ? (
        <>
          <button type="button" className="tr-nav" style={{ left: 20 }} aria-label="Previous photo" onClick={() => setIndex((at - 1 + photos.length) % photos.length)}>←</button>
          <button type="button" className="tr-nav" style={{ right: 20 }} aria-label="Next photo" onClick={() => setIndex((at + 1) % photos.length)}>→</button>
        </>
      ) : null}

      <div className="tr-card">
        <p className={`tr-lbl ${hero.tone}`}>{hero.eyebrow}</p>
        <h2>{place.title}</h2>
        {hero.meta ? <p className="m">{hero.meta}</p> : null}
        <div className="mt-4 flex flex-wrap gap-2">
          {hero.actions.map((a) => (
            <Link key={a.href + a.label} href={a.href} className={a.primary ? 'tr-btn' : 'tr-ghost'}>{a.label}</Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function studentHero(o: Overview): Hero | null {
  const next = o.next
  if (next?.listing_id?._id) {
    const place = o.places.get(next.listing_id._id) || (next.listing_id as Place)
    const confirmed = next.status === 'confirmed'
    return {
      place,
      eyebrow: `Up next · ${formatWhen(next.requested_date, o.now)} · ${confirmed ? 'confirmed' : 'waiting to confirm'}`,
      tone: confirmed ? 'tr-ok' : 'tr-wait',
      meta: [place.price_per_year ? `${money(place.price_per_year)} / year` : '', walk(place), areaOf(place.address)].filter(Boolean).join(' · '),
      actions: [
        { href: `/listings/${place._id}`, label: 'See the place', primary: true },
        { href: '/messages', label: 'Messages' },
        { href: '/dashboard/viewings', label: 'All viewings' },
      ],
    }
  }
  const held = o.held[0]?.listing_id
  const top = held?._id ? o.places.get(held._id) || (held as Place) : o.saved[0]
  if (!top) return null
  return {
    place: top,
    eyebrow: held ? 'Secured · deposit held until move-in' : 'Top of your saved rooms',
    tone: 'tr-sig',
    meta: [top.price_per_year ? `${money(top.price_per_year)} / year` : '', walk(top), areaOf(top.address)].filter(Boolean).join(' · '),
    actions: held
      ? [{ href: `/listings/${top._id}`, label: 'See the place', primary: true }, { href: '/dashboard/secured', label: 'Secured spaces' }]
      : [{ href: `/listings/${top._id}`, label: 'Book a viewing', primary: true }, { href: '/dashboard/saved', label: 'Compare saved' }],
  }
}

function listerHero(o: Overview): Hero | null {
  const byRequests = [...o.pins].sort((a, b) => b.requests - a.requests)
  const busiest = byRequests[0]?.requests ? byRequests[0] : null
  const live = busiest || o.pins.find((p) => p.kind === 'live' || p.kind === 'check') || o.pins[0]
  if (!live) return null
  const place = live.place
  const stale = isStale(place)
  return {
    place,
    eyebrow: busiest
      ? `${busiest.requests} viewing request${busiest.requests === 1 ? '' : 's'} waiting`
      : stale
      ? 'Live · needs a fresh availability check'
      : place.status === 'active'
      ? 'Live on Spacia'
      : `Listing · ${place.status}`,
    tone: busiest ? 'tr-sig' : stale ? 'tr-wait' : 'tr-ok',
    meta: [place.price_per_year ? `${money(place.price_per_year)} / year` : '', `${place.views || 0} views`, `${place.inquiries || 0} enquiries`].join(' · '),
    actions: [
      busiest ? { href: '/dashboard/viewings', label: 'Answer requests', primary: true } : { href: '/dashboard/listings', label: 'Manage listings', primary: true },
      { href: `/dashboard/listings/${place._id}/edit`, label: 'Edit listing' },
      { href: `/listings/${place._id}`, label: 'See it live' },
    ],
  }
}

function Head({ o, sub, actions }: { o: Overview; sub: React.ReactNode; actions: React.ReactNode }) {
  const role = o.isStudent ? 'Student' : o.user?.role === 'agent' ? 'Agent' : 'Landlord'
  return (
    <header>
      <p className="tr-lbl">{todayLabel()} <span>· {role}</span></p>
      <h1 className="tr-h1 mt-3">{greeting(o.user?.full_name)}</h1>
      <p className="tr-sub">{sub}</p>
      <div className="mt-5 flex flex-wrap gap-2">{actions}</div>
    </header>
  )
}

function Week({ o }: { o: Overview }) {
  const reviewable = o.viewings.filter((v) => v.can_review && v.listing_id?._id)
  return (
    <section className="mt-12">
      <div className="tr-head">
        <span className="tr-lbl">{o.isStudent ? 'Your viewings' : 'Viewing requests'}{o.loading.viewings ? '' : ` · ${o.upcoming.length}`}</span>
        <Link href="/dashboard/viewings" className="tr-lbl"><span className="tr-sig">All</span></Link>
      </div>
      {o.loading.viewings ? (
        <Skeleton />
      ) : o.upcoming.length === 0 && reviewable.length === 0 ? (
        <p className="tr-empty">
          {o.isStudent ? <>No viewings booked yet. <Link href="/listings">Browse rooms</Link></> : <>No requests yet. Fresh, proof-backed listings get more.</>}
        </p>
      ) : (
        <>
          {o.upcoming.slice(0, 4).map((v) => {
            const d = dayParts(v.requested_date)
            const confirmed = v.status === 'confirmed'
            const who = o.isStudent ? v.listing_id?.title || 'Viewing' : v.student_id?.full_name || 'A student'
            const note = o.isStudent
              ? [confirmed ? 'Confirmed' : 'Waiting for the lister to confirm', areaOf(v.listing_id?.address)].filter(Boolean).join(' · ')
              : `${v.listing_id?.title || 'Listing'} · ${confirmed ? 'Confirmed' : 'Reply needed'}`
            return (
              <Link key={v._id} href="/dashboard/viewings" className="tr-day">
                <span className={`tr-day-n ${v === o.next ? 'tr-sig' : ''}`}>
                  {d.day}
                  <span className={`tr-lbl ${v === o.next ? 'tr-sig' : ''}`}>{d.weekday}</span>
                </span>
                <span className="tr-row-main">
                  <span className="tr-row-t">{d.time} · {who}</span>
                  <span className={`tr-row-s ${confirmed ? 'tr-ok' : o.isStudent ? 'tr-wait' : 'tr-sig'}`}>{note}</span>
                </span>
              </Link>
            )
          })}
          {o.isStudent
            ? reviewable.slice(0, 2).map((v) => (
                <Link key={v._id} href={`/listings/${v.listing_id?._id}?review=1`} className="tr-row">
                  <span className="tr-row-main">
                    <span className="tr-row-t">How was {v.listing_id?.title || 'the viewing'}?</span>
                    <span className="tr-row-s">Leave a review for other students</span>
                  </span>
                  <span className="tr-tag tr-sig">Review</span>
                </Link>
              ))
            : null}
        </>
      )}
    </section>
  )
}

function StudentSide({ o }: { o: Overview }) {
  const sub = o.loading.viewings ? ' ' : o.next ? (
    <>Your next viewing is <b>{formatWhen(o.next.requested_date, o.now)}</b>{areaOf(o.next.listing_id?.address) ? ` in ${areaOf(o.next.listing_id?.address)}` : ''}.</>
  ) : (
    'No viewings booked yet. Find a room you like, then book a viewing.'
  )
  return (
    <section className="tr-side">
      <Head o={o} sub={sub} actions={<Link href="/listings" className="tr-btn">Find rooms</Link>} />
      <Week o={o} />

      <section className="mt-12">
        <div className="tr-head">
          <span className="tr-lbl">Saved{o.loading.saved ? '' : ` · ${o.saved.length}`}</span>
          <Link href="/dashboard/saved" className="tr-lbl"><span className="tr-sig">Compare</span></Link>
        </div>
        {o.loading.saved ? (
          <Skeleton rows={1} />
        ) : o.saved.length === 0 ? (
          <p className="tr-empty">Nothing saved yet. Tap the bookmark on any room.</p>
        ) : (
          <div className="tr-saved">
            {o.saved.slice(0, 3).map((p) => (
              <Link key={p._id} href={`/listings/${p._id}`} className="min-w-0">
                <Photo src={p.photos?.[0]} alt="" />
                <span className="tr-row-t mt-2" style={{ fontSize: 14 }}>{p.title}</span>
                <span className="tr-row-s">{[p.price_per_year ? money(p.price_per_year) : '', p.distance_minutes !== undefined ? `${p.distance_minutes} min` : ''].filter(Boolean).join(' · ')}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-12">
        <div className="tr-head">
          <span className="tr-lbl">Messages{o.loading.messages ? '' : ` · ${o.conversations.length}`}</span>
          <Link href="/messages" className="tr-lbl"><span className="tr-sig">Inbox</span></Link>
        </div>
        <MessageRows conversations={o.conversations} isStudent loading={o.loading.messages} />
      </section>

      <div className="mt-12"><FootStrip o={o} /></div>
    </section>
  )
}

function ListerSide({ o }: { o: Overview }) {
  const active = o.listings.filter((l) => l.status === 'active')
  const stale = o.listings.filter(isStale)
  const awaitingFee = o.listings.filter((l) => l.status === 'pending' && !l.fee_paid)
  const status = o.verificationStatus
  const sub = o.loading.viewings ? ' ' : o.pending.length > 0 ? (
    <><b>{o.pending.length} viewing request{o.pending.length === 1 ? '' : 's'}</b> waiting for your reply.</>
  ) : o.next ? (
    <>Your next viewing is <b>{formatWhen(o.next.requested_date, o.now)}</b>.</>
  ) : (
    'No viewing requests right now.'
  )
  return (
    <section className="tr-side">
      <Head
        o={o}
        sub={sub}
        actions={<><Link href="/dashboard/listings/new" className="tr-btn">New listing</Link><Link href="/dashboard/listings" className="tr-ghost">Manage</Link></>}
      />

      <div className="tr-figs">
        <div>
          <p className="tr-lbl">Requests</p>
          <p className="tr-fig-v">{o.loading.viewings ? '–' : o.viewings.length}{o.pending.length ? <small className="tr-sig">{o.pending.length} new</small> : null}</p>
        </div>
        <div>
          <p className="tr-lbl">Live</p>
          <p className="tr-fig-v">
            {o.loading.listings ? '–' : active.length}
            {stale.length ? <small className="tr-wait">{stale.length} to recheck</small> : awaitingFee.length ? <small className="tr-wait">{awaitingFee.length} awaiting fee</small> : null}
          </p>
        </div>
        <div>
          <p className="tr-lbl">Held</p>
          <p className="tr-fig-v">{o.loading.reservations ? '–' : money(o.heldTotal)}{o.held.length ? <small className="text-ink-muted">{o.held.length} space{o.held.length === 1 ? '' : 's'}</small> : null}</p>
        </div>
        <div>
          <p className="tr-lbl">Verification</p>
          <p className={`tr-fig-v ${status === 'verified' ? 'tr-ok' : ''}`}>
            {o.loading.verification ? '–' : status === 'verified' ? 'Verified' : status === 'pending' ? 'In review' : status === 'suspended' ? 'Resubmit' : 'Not yet'}
          </p>
        </div>
      </div>

      <Week o={o} />

      <section className="mt-12">
        <div className="tr-head">
          <span className="tr-lbl">Listings{o.loading.listings ? '' : ` · ${o.listings.length}`}</span>
          <Link href="/dashboard/listings" className="tr-lbl"><span className="tr-sig">Manage</span></Link>
        </div>
        {o.loading.listings ? (
          <Skeleton />
        ) : o.listings.length === 0 ? (
          <p className="tr-empty">No listings yet. <Link href="/dashboard/listings/new">Create your first</Link></p>
        ) : (
          o.listings.slice(0, 4).map((l) => {
            const isOld = isStale(l)
            const canPay = l.status === 'pending' && !l.fee_paid && status === 'verified'
            return (
              <div key={l._id} className="tr-row">
                <span className="tr-thumb"><Photo src={l.photos?.[0]} alt="" /></span>
                <Link href={l.status === 'pending' ? `/dashboard/listings/${l._id}/edit` : `/listings/${l._id}`} className="tr-row-main">
                  <span className="tr-row-t">{l.title}</span>
                  <span className="tr-row-s">{TYPE_LABELS[l.property_type || ''] || l.property_type} · {money(l.price_per_year)} / year · {l.views || 0} views</span>
                </Link>
                {canPay ? (
                  <PayNowButton listingId={l._id} />
                ) : (
                  <span className={`tr-tag ${isOld ? 'tr-wait' : l.status === 'active' ? 'tr-ok' : l.status === 'flagged' ? 'tr-bad' : ''}`}>
                    {isOld ? 'Check' : l.status === 'active' ? 'Live' : l.status}
                  </span>
                )}
              </div>
            )
          })
        )}
      </section>

      <section className="mt-12">
        <div className="tr-head">
          <span className="tr-lbl">Messages{o.loading.messages ? '' : ` · ${o.conversations.length}`}</span>
          <Link href="/messages" className="tr-lbl"><span className="tr-sig">Inbox</span></Link>
        </div>
        <MessageRows conversations={o.conversations} isStudent={false} loading={o.loading.messages} />
      </section>

      <div className="mt-12"><FootStrip o={o} /></div>
    </section>
  )
}

export default function SplitView() {
  const o = useOverview()
  if (!o.user) return null
  const hero = o.isStudent ? studentHero(o) : listerHero(o)
  const loading = o.isStudent ? o.loading.viewings || o.loading.saved : o.loading.listings
  const empty = o.isStudent ? (
    <>
      <p className="tr-lbl">Up next</p>
      <h2>No viewing booked yet.</h2>
      <p className="m">Save rooms you like and book a viewing. The next one shows up here, full size.</p>
      <div className="mt-4"><Link href="/listings" className="tr-btn">Find rooms</Link></div>
    </>
  ) : (
    <>
      <p className="tr-lbl">Your listings</p>
      <h2>No listings yet.</h2>
      <p className="m">Add photos, the exact rent and every fee. Your busiest listing shows up here.</p>
      <div className="mt-4"><Link href="/dashboard/listings/new" className="tr-btn">New listing</Link></div>
    </>
  )

  return (
    <div className="tr">
      <div className="tr-split">
        <Stage key={hero?.place._id ?? 'none'} hero={hero} loading={loading} empty={empty} />
        {o.isStudent ? <StudentSide o={o} /> : <ListerSide o={o} />}
      </div>
      <LayoutSwitch current="split" />
    </div>
  )
}
