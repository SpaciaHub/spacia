'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useTheme } from '@/context/ThemeContext'
import { DashboardNav } from '@/components/dashboard/DashboardShell'
import { greeting, todayLabel } from '@/components/dashboard/RooflineHome'
import { approxSpot, campusFor, DEFAULT_CAMPUS, insideNigeria, mapStyleUrl, type LatLng } from '@/lib/campus-geo'
import { FootStrip, PayNowButton, Photo, Skeleton } from './parts'
import { areaOf, formatWhen, money, useOverview, type Overview, type PlacePin } from './overview-data'
import './map-room.css'

// The dashboard home, "Map room": everything you're weighing up on a street map around your campus, with a
// list beside it, nearest to the gate first. Rooms the lister has pinned sit on their exact spot. Rooms without
// a pin get an approximate spot, counted out from campus by their walking minutes, and are drawn hollow.

type Filter = 'all' | 'viewings' | 'saved' | 'secured' | 'requests' | 'live' | 'check'
type Spot = { at: LatLng; exact: boolean }
type Pt = { x: number; y: number }
type Box = { x: number; y: number; w: number; h: number }
type View = { w: number; h: number; wide: boolean; phone: boolean; moved: number }

function mostCommon(values: (string | undefined)[]) {
  const counts = new Map<string, number>()
  values.forEach((v) => v && counts.set(v, (counts.get(v) || 0) + 1))
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
}

function pinColour(pin: PlacePin) {
  if (pin.kind === 'viewing' || pin.requests > 0) return 'var(--mo-signal)'
  if (pin.kind === 'secured') return 'var(--ls-good)'
  if (pin.kind === 'check') return 'var(--ls-warn)'
  if (pin.kind === 'pending' || pin.kind === 'other') return 'var(--sp-ink-muted)'
  return 'var(--sp-ink)'
}

function status(pin: PlacePin, o: Overview): { text: string; tone: string } {
  const p = pin.place
  if (o.isStudent) {
    if (pin.kind === 'secured') return { text: pin.viewing ? `Deposit held · viewing ${formatWhen(pin.viewing.requested_date, o.now)}` : 'Deposit held until move-in', tone: 'mr-ok' }
    if (pin.kind === 'viewing' && pin.viewing) {
      const confirmed = pin.viewing.status === 'confirmed'
      return { text: `Viewing ${formatWhen(pin.viewing.requested_date, o.now)}${confirmed ? '' : ' · waiting'}`, tone: confirmed ? 'mr-sig' : 'mr-wait' }
    }
    return { text: `Saved${p.price_per_year ? ` · ${money(p.price_per_year)}` : ''}`, tone: '' }
  }
  if (pin.requests > 0) return { text: `${pin.requests} viewing request${pin.requests === 1 ? '' : 's'} waiting`, tone: 'mr-sig' }
  if (pin.kind === 'check') return { text: 'Needs a fresh availability check', tone: 'mr-wait' }
  if (pin.kind === 'live') return { text: `Live · ${p.views || 0} views · ${money(p.price_per_year)}`, tone: '' }
  if (p.pilot_status === 'requested') return { text: 'Pilot review', tone: 'mr-wait' }
  if (pin.kind === 'pending' && p.pilot_status === 'approved') return { text: 'Fee waived', tone: 'mr-wait' }
  if (pin.kind === 'pending') return { text: p.fee_paid ? 'In review' : 'Awaiting listing fee', tone: 'mr-wait' }
  return { text: p.status || 'Listing', tone: '' }
}

function matches(pin: PlacePin, filter: Filter) {
  switch (filter) {
    case 'viewings': return pin.kind === 'viewing' || Boolean(pin.viewing)
    case 'saved': return pin.kind === 'saved'
    case 'secured': return pin.kind === 'secured'
    case 'requests': return pin.requests > 0
    case 'live': return pin.kind === 'live'
    case 'check': return pin.kind === 'check' || pin.kind === 'pending'
    default: return true
  }
}

// Each place's spot: the lister's pin, or an approximate one. Pins arrive nearest first, so rooms that
// share an area fan out in the same order every time.
function spotsFor(pins: PlacePin[]) {
  const out = new Map<string, Spot>()
  const perArea = new Map<string, number>()
  pins.forEach(({ place }) => {
    if (insideNigeria(place.location)) {
      out.set(place._id, { at: { lat: place.location.lat, lng: place.location.lng }, exact: true })
      return
    }
    const area = areaOf(place.address) || 'Nearby'
    const key = `${place.nearest_university}|${area}`
    const nth = perArea.get(key) ?? 0
    perArea.set(key, nth + 1)
    const at = approxSpot(place, area, nth)
    if (at) out.set(place._id, { at, exact: false })
  })
  return out
}

const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

// Text on the map (the popover and the name chips) is placed in screen pixels, so it only appears where it
// doesn't cover a pin, another label, the list panel or the map's controls. Re-run as the map moves.
function placeText(args: { view: View; px: Map<string, Pt>; shown: PlacePin[]; selectedId: string | null; campuses: { code: string; at: Pt }[]; legend: boolean }) {
  const { view, px, shown, selectedId, campuses, legend } = args
  const { w, h, wide, phone } = view
  const popW = phone ? 270 : 250
  const popH = phone ? 86 : 186
  const taken: Box[] = [
    { x: w - 330, y: 0, w: 330, h: 80 },
    { x: w - 64, y: h - 120, w: 64, h: 120 },
  ]
  if (wide) taken.push({ x: 0, y: 0, w: 432, h })
  if (legend) taken.push({ x: wide ? 432 : 0, y: h - 60, w: 330, h: 60 })
  campuses.forEach((c) => taken.push({ x: c.at.x - c.code.length * 6 - 18, y: c.at.y - 16, w: c.code.length * 12 + 36, h: 32 }))
  const onScreen = (p: Pt) => p.x > -20 && p.x < w + 20 && p.y > -20 && p.y < h + 20
  shown.forEach((pin) => {
    const p = px.get(pin.place._id)
    if (p && onScreen(p)) taken.push({ x: p.x - 15, y: p.y - 15, w: 30, h: 30 })
  })
  const free = (b: Box) => b.x > 0 && b.x + b.w < w && b.y > 0 && b.y + b.h < h && !taken.some((t) => hit(t, b))

  let pop: { left: number; top: number } | null = null
  const s = selectedId ? px.get(selectedId) : undefined
  if (s && onScreen(s) && shown.some((pin) => pin.place._id === selectedId)) {
    const minLeft = wide ? 444 : 12
    const fit = (left: number, top: number): Box => ({
      x: Math.max(minLeft, Math.min(w - popW - 12, left)),
      y: Math.max(84, Math.min(h - popH - 12, top)),
      w: popW,
      h: popH,
    })
    // Try spots all round the pin and keep the nearest one that covers nothing.
    taken.push({ x: s.x - 20, y: s.y - 20, w: 40, h: 40 })
    let best = fit(s.x - popW / 2, s.y - 26 - popH)
    let bestCost = Infinity
    for (let left = s.x - popW - 90; left <= s.x + 90; left += 15) {
      for (let top = s.y - popH - 90; top <= s.y + 90; top += 15) {
        const b = fit(left, top)
        const gapX = Math.max(b.x - s.x, s.x - (b.x + b.w), 0)
        const gapY = Math.max(b.y - s.y, s.y - (b.y + b.h), 0)
        const cost = taken.filter((t) => hit(t, b)).length * 1000 + Math.hypot(gapX, gapY) + (gapY ? 0 : 8)
        if (cost < bestCost) {
          best = b
          bestCost = cost
        }
      }
    }
    pop = { left: best.x, top: best.y }
    taken.push(best)
  }

  const rank = (pin: PlacePin) => (pin.requests > 0 || pin.kind === 'viewing' || pin.kind === 'secured' ? 0 : 1)
  const chips = new Map<string, 'right' | 'left'>()
  ;[...shown].sort((a, b) => rank(a) - rank(b)).forEach((pin) => {
    const p = px.get(pin.place._id)
    if (!p || !onScreen(p) || pin.place._id === selectedId) return
    const cw = Math.min(200, pin.place.title.length * 7 + 24)
    const right = { x: p.x + 18, y: p.y - 14, w: cw, h: 28 }
    const left = { x: p.x - 18 - cw, y: p.y - 14, w: cw, h: 28 }
    for (const [side, box] of [['right', right], ['left', left]] as const) {
      if (free(box)) {
        taken.push(box)
        chips.set(pin.place._id, side)
        break
      }
    }
  })
  return { pop, chips }
}

function measure(el: HTMLElement, moved: number): View {
  return {
    w: el.clientWidth,
    h: el.clientHeight,
    wide: window.matchMedia('(min-width: 1024px)').matches,
    phone: window.matchMedia('(max-width: 767px)').matches,
    moved,
  }
}

function routeData(from?: LatLng, to?: LatLng): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: from && to ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[from.lng, from.lat], [to.lng, to.lat]] } }] : [],
  }
}

export default function MapRoom() {
  const o = useOverview()
  const { theme } = useTheme()
  const [filter, setFilter] = useState<Filter>('all')
  const [picked, setPicked] = useState<string | null>(null)
  const holder = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<MapLibreMap | null>(null)
  const [view, setView] = useState<View>({ w: 0, h: 0, wide: true, phone: false, moved: 0 })
  const styleRef = useRef('')
  const routeRef = useRef(routeData())
  const fitted = useRef(false)

  const spots = useMemo(() => spotsFor(o.pins), [o.pins])
  const home = campusFor(mostCommon(o.pins.map((p) => p.place.nearest_university))) ?? DEFAULT_CAMPUS
  const homeRef = useRef(home)
  const themeRef = useRef(theme)

  // Create the map once the page has a user (the map's box only renders then).
  useEffect(() => {
    const el = holder.current
    if (!o.user || !el) return
    let cancelled = false
    let frame = 0
    let created: MapLibreMap | undefined
    import('maplibre-gl').then((maplibregl) => {
      if (cancelled) return
      const phone = window.matchMedia('(max-width: 767px)').matches
      styleRef.current = mapStyleUrl(themeRef.current)
      const m = new maplibregl.Map({
        container: el,
        style: styleRef.current,
        center: [homeRef.current.lng, homeRef.current.lat],
        zoom: 14,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        // On phones the map sits in a scrolling page, so one finger scrolls the page and two move the map.
        cooperativeGestures: phone,
      })
      created = m
      m.touchZoomRotate.disableRotation()
      m.keyboard.disableRotation()
      m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'bottom-right')
      const sync = () => {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => setView((v) => measure(el, v.moved + 1)))
      }
      m.on('move', sync)
      m.on('resize', sync)
      m.on('load', sync)
      // The dashed walk line is our own layer, so it's added again whenever the theme swaps the style.
      m.on('style.load', () => {
        const signal = getComputedStyle(el).getPropertyValue('--mo-signal').trim() || '#ff5a2c'
        if (!m.getSource('mr-route')) m.addSource('mr-route', { type: 'geojson', data: routeRef.current })
        if (!m.getLayer('mr-route')) {
          m.addLayer({
            id: 'mr-route',
            type: 'line',
            source: 'mr-route',
            layout: { 'line-cap': 'round' },
            paint: { 'line-color': signal, 'line-width': 3, 'line-dasharray': [0.6, 2] },
          })
        }
      })
      setMap(m)
      sync()
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      created?.remove()
    }
  }, [o.user])

  useEffect(() => {
    themeRef.current = theme
    const url = mapStyleUrl(theme)
    if (map && styleRef.current !== url) {
      styleRef.current = url
      map.setStyle(url)
    }
  }, [map, theme])

  const shown = o.pins.filter((pin) => matches(pin, filter))
  const lead = o.isStudent
    ? o.pins.find((p) => p.viewing && p.place._id === o.next?.listing_id?._id) || o.pins.find((p) => p.kind === 'secured') || o.pins[0]
    : [...o.pins].sort((a, b) => b.requests - a.requests)[0]
  const selectedId = picked ?? lead?.place._id ?? null
  const selected = o.pins.find((p) => p.place._id === selectedId)
  const selectedSpot = selectedId ? spots.get(selectedId) : undefined
  const selectedCampus = campusFor(selected?.place.nearest_university)
  const gate = mostCommon(o.pins.map((p) => p.place.nearest_gate)) || 'the gate'
  const loading = o.isStudent ? o.loading.viewings || o.loading.saved : o.loading.listings
  const campuses = [...new Set(o.pins.map((p) => campusFor(p.place.nearest_university)?.code).filter(Boolean))].map((code) => campusFor(code)!)
  if (!campuses.length) campuses.push(home)
  const hasApprox = [...spots.values()].some((s) => !s.exact)

  // Frame every place and its campus once the data is in.
  useEffect(() => {
    if (!map || fitted.current || loading) return
    fitted.current = true
    const points = [...spots.values()].map((s) => s.at)
    const lats = points.map((p) => p.lat).concat(home.lat)
    const lngs = points.map((p) => p.lng).concat(home.lng)
    if (points.length === 0) {
      map.jumpTo({ center: [home.lng, home.lat], zoom: 14 })
      return
    }
    const wide = window.matchMedia('(min-width: 1024px)').matches
    map.fitBounds(
      [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
      { padding: { top: 110, bottom: 70, left: wide ? 460 : 40, right: 80 }, maxZoom: 15.5, duration: 0 }
    )
  }, [map, loading, spots, home])

  // The walk line runs from the picked room to its campus.
  useEffect(() => {
    routeRef.current = routeData(selectedSpot?.at, selectedCampus)
    const source = map?.getSource('mr-route') as GeoJSONSource | undefined
    source?.setData(routeRef.current)
  }, [map, selectedSpot, selectedCampus])

  if (!o.user) return null

  function pick(id: string) {
    setPicked(id)
    const spot = spots.get(id)
    if (!map || !spot) return
    const p = map.project([spot.at.lng, spot.at.lat])
    const left = view.wide ? 460 : 30
    if (p.x < left || p.x > view.w - 40 || p.y < 100 || p.y > view.h - 60) {
      map.easeTo({ center: [spot.at.lng, spot.at.lat], offset: [view.wide ? 210 : 0, 30], duration: 600 })
    }
  }

  // Screen positions for this frame. `view.moved` changes on every map move, which re-renders and re-projects.
  const px = new Map<string, Pt>()
  const campusPx: { code: string; at: Pt }[] = []
  if (map && view.w) {
    spots.forEach((s, id) => {
      const p = map.project([s.at.lng, s.at.lat])
      px.set(id, { x: p.x, y: p.y })
    })
    campuses.forEach((c) => {
      const p = map.project([c.lng, c.lat])
      campusPx.push({ code: c.code, at: { x: p.x, y: p.y } })
    })
  }
  const text = map && view.w ? placeText({ view, px, shown, selectedId, campuses: campusPx, legend: hasApprox }) : null

  const chips: { key: Filter; label: string }[] = o.isStudent
    ? [
        { key: 'all', label: 'All' },
        { key: 'viewings', label: 'Viewings' },
        { key: 'saved', label: 'Saved' },
        ...(o.held.length ? [{ key: 'secured' as Filter, label: 'Secured' }] : []),
      ]
    : [
        { key: 'all', label: 'All' },
        { key: 'requests', label: 'Requests' },
        { key: 'live', label: 'Live' },
        { key: 'check', label: 'Needs attention' },
      ]

  const sub = o.isStudent
    ? o.pins.length
      ? `${o.pins.length} place${o.pins.length === 1 ? '' : 's'} on your map, nearest to the gate first.`
      : 'Save rooms or book viewings and they appear on your map.'
    : o.pending.length
    ? `${o.pending.length} viewing request${o.pending.length === 1 ? '' : 's'} waiting. Your listings, nearest to the gate first.`
    : 'Your listings, nearest to the gate first.'

  const review = o.isStudent ? o.reviewable[0] : undefined
  const canPay = !o.isStudent && selected?.place.status === 'pending' && !selected.place.fee_paid &&
    (!selected.place.pilot_status || selected.place.pilot_status === 'declined') && o.verificationStatus === 'verified'

  return (
    <div className="mr">
      <div className="mr-nav">
        <DashboardNav />
      </div>

      <div className="mr-map">
        {/* data-lenis-prevent: the wheel zooms the map here instead of scrolling the page. */}
        <div ref={holder} className="mr-gl" data-lenis-prevent />

        <div className="mr-overlay">
          {campusPx.map((c) => (
            <span key={c.code} className="mr-campus" style={{ left: c.at.x, top: c.at.y }}>{c.code}</span>
          ))}

          {shown.map((pin) => {
            const p = px.get(pin.place._id)
            if (!p || p.x < -30 || p.y < -30 || p.x > view.w + 30 || p.y > view.h + 30) return null
            const on = pin.place._id === selectedId
            const side = text?.chips.get(pin.place._id)
            const exact = spots.get(pin.place._id)?.exact
            const colour = pinColour(pin)
            return (
              <button
                key={pin.place._id}
                type="button"
                className={`mr-pin${on ? ' on' : ''}${side === 'left' ? ' flip' : ''}`}
                style={{ left: p.x, top: p.y }}
                onClick={() => pick(pin.place._id)}
                aria-label={`${pin.place.title}${exact ? '' : ', approximate spot'}`}
                aria-pressed={on}
              >
                <span className={`mr-dot${exact ? '' : ' approx'}`} style={exact ? { background: colour } : { color: colour }}>
                  {pin.requests > 0 ? <b>{pin.requests}</b> : null}
                </span>
                {on ? null : <span className={`chip${side ? ' show' : ''}`}>{pin.place.title}</span>}
              </button>
            )
          })}

          {selected && text?.pop ? (
            <Link
              href={o.isStudent ? `/listings/${selected.place._id}` : selected.requests > 0 ? '/dashboard/viewings' : `/listings/${selected.place._id}`}
              className="mr-pop"
              style={{ left: text.pop.left, top: text.pop.top }}
            >
              <Photo src={selected.place.photos?.[0]} alt="" />
              <span className="mr-pop-text">
                <span className="mr-row-t" style={{ fontSize: 14, fontWeight: 600 }}>{selected.place.title}</span>
                <span className={`mr-row-s ${status(selected, o).tone}`}>{status(selected, o).text}</span>
                <span className="mr-row-s">
                  {selected.place.distance_minutes !== undefined ? `${selected.place.distance_minutes} min walk to ${selected.place.nearest_gate || gate}` : 'Walk not given'}
                  {selectedSpot && !selectedSpot.exact ? ' · approximate spot' : ''} →
                </span>
              </span>
            </Link>
          ) : null}
        </div>

        <div className="mr-map-top">
          <Link href="/messages" className="mr-ghost">Messages{o.conversations.length ? <span className="mr-sig">{o.conversations.length}</span> : null}</Link>
          {o.isStudent ? <Link href="/listings" className="mr-btn">Find rooms</Link> : <Link href="/dashboard/listings/new" className="mr-btn">New listing</Link>}
        </div>

        {hasApprox ? (
          <p className="mr-legend">
            <span className="mr-dot approx" aria-hidden="true" />
            {o.isStudent ? 'Hollow pins are approximate until the lister pins the room.' : 'Hollow pins are approximate. Add a map pin when you edit the listing.'}
          </p>
        ) : null}
      </div>

      <aside className="mr-panel" aria-label={o.isStudent ? 'Your places' : 'Your listings'}>
        <p className="mr-lbl">{todayLabel()}</p>
        <h1 className="mt-2 text-[30px] font-semibold leading-[1.05] tracking-[-0.035em]">{greeting(o.user.full_name)}</h1>
        <p className="mt-2 text-[15px] leading-snug text-ink-muted">{sub}</p>
        {review?.listing_id ? (
          <Link href={`/listings/${review.listing_id._id}?review=1`} className="mr-nudge">
            How was <b>{review.listing_id.title}</b>? Leave a review
          </Link>
        ) : null}

        <div className="mr-chips" role="group" aria-label="Show">
          {chips.map((c) => (
            <button key={c.key} type="button" aria-pressed={filter === c.key} onClick={() => setFilter(c.key)}>{c.label}</button>
          ))}
        </div>

        <div className="mr-panel-list">
          {loading ? (
            <Skeleton rows={4} />
          ) : shown.length === 0 ? (
            <p className="mr-empty">
              {o.pins.length === 0
                ? o.isStudent ? <>Nothing here yet. <Link href="/listings">Find rooms near your school</Link></> : <>No listings yet. <Link href="/dashboard/listings/new">Create your first</Link></>
                : 'Nothing in this filter.'}
            </p>
          ) : (
            shown.map((pin) => {
              const s = status(pin, o)
              return (
                <button key={pin.place._id} type="button" className="mr-item" aria-pressed={pin.place._id === selectedId} onClick={() => pick(pin.place._id)}>
                  <span className="mr-thumb"><Photo src={pin.place.photos?.[0]} alt="" /></span>
                  <span className="mr-row-main">
                    <span className="mr-row-t" style={{ fontSize: 14 }}>{pin.place.title}</span>
                    <span className={`mr-row-s ${s.tone}`}>{s.text}</span>
                  </span>
                  <span className="mr-tag" style={{ color: 'var(--sp-ink)' }}>{pin.place.distance_minutes !== undefined ? `${pin.place.distance_minutes} min` : '–'}</span>
                </button>
              )
            })
          )}
        </div>

        {selected ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {o.isStudent ? (
              <>
                <Link href={`/listings/${selected.place._id}`} className="mr-btn">See the place</Link>
                {selected.viewing ? <Link href="/dashboard/viewings" className="mr-ghost">Viewing details</Link> : null}
              </>
            ) : (
              <>
                {selected.requests > 0 ? (
                  <Link href="/dashboard/viewings" className="mr-btn">Answer requests</Link>
                ) : canPay ? (
                  <PayNowButton listingId={selected.place._id} className="mr-btn" />
                ) : (
                  <Link href={`/listings/${selected.place._id}`} className="mr-btn">See it live</Link>
                )}
                <Link href={`/dashboard/listings/${selected.place._id}/edit${selectedSpot?.exact ? '' : '#map-pin'}`} className="mr-ghost">
                  {selectedSpot?.exact ? 'Edit' : 'Add map pin'}
                </Link>
              </>
            )}
          </div>
        ) : null}

        <div className="mt-4"><FootStrip o={o} /></div>
      </aside>
    </div>
  )
}
