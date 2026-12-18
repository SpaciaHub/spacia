'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { greeting, todayLabel } from '@/components/dashboard/RooflineHome'
import LayoutSwitch from './LayoutSwitch'
import { FootStrip, Photo, Skeleton } from './parts'
import { areaOf, formatWhen, money, useOverview, type Overview, type PlacePin } from './overview-data'
import './try.css'

// Trial layout "Map room": a schematic map of everything you're weighing up, placed by walking minutes from the gate,
// with a floating list sorted nearest first. Listings have no coordinates, so the map is not to scale: each pin's
// distance from the gate follows its minutes, and its direction only groups rooms in the same area.

const W = 1600
const H = 900
const GATE = { x: 1170, y: 450 }

type Filter = 'all' | 'viewings' | 'saved' | 'secured' | 'requests' | 'live' | 'check'

function hash(text: string) {
  let h = 0
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0
  return h
}

function mostCommon(values: (string | undefined)[]) {
  const counts = new Map<string, number>()
  values.forEach((v) => v && counts.set(v, (counts.get(v) || 0) + 1))
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
}

type Pt = { x: number; y: number }
type Box = { x: number; y: number; w: number; h: number }

// Walking minutes to distance from the gate: near rooms spread out, far ones still fit on the map.
const radius = (minutes: number) => 110 + 560 * (1 - Math.exp(-Math.min(minutes, 45) / 12))
const RINGS = [10, 20]

const polar = (r: number, deg: number): Pt => ({
  x: Math.min(1120, Math.max(80, GATE.x + r * Math.cos((deg * Math.PI) / 180))),
  y: Math.min(830, Math.max(70, GATE.y - r * Math.sin((deg * Math.PI) / 180))),
})

// Distance from the gate follows walking minutes; the direction groups an area, then nudges a pin
// sideways until it clears the ones already placed. Pins come in nearest first.
function layout(pins: PlacePin[]) {
  const points = new Map<string, Pt>()
  const areas = new Map<string, { deg: number; r: number }>()
  const placed: Pt[] = [GATE]
  pins.forEach((pin) => {
    const minutes = pin.place.distance_minutes
    if (minutes === undefined) return
    const area = areaOf(pin.place.address) || 'Nearby'
    const base = 140 + (hash(area.toLowerCase()) % 80)
    const r = radius(minutes)
    let spot: Pt | null = null
    for (let i = 0; i <= 10 && !spot; i++) {
      const pt = polar(r, base + Math.ceil(i / 2) * 9 * (i % 2 ? 1 : -1))
      if (placed.every((q) => Math.hypot(q.x - pt.x, q.y - pt.y) >= 70)) spot = pt
    }
    spot ??= polar(r, base)
    placed.push(spot)
    points.set(pin.place._id, spot)
    if (!areas.has(area)) areas.set(area, { deg: base, r })
  })
  return { points, areas }
}

// Where a phone's view of the map centres: on the picked pin and the gate together when both fit.
const focusOn = (pinX: number, gateX: number, view: number) => (Math.abs(gateX - pinX) + 160 < view ? (pinX + gateX) / 2 : pinX)

const hit = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h


// Everything with text on the map is placed in pixels once the map's size is known, so labels only
// appear where they don't cover a pin, another label, the popover or the controls.
function placeText(args: {
  size: { w: number; h: number; view: number; wide: boolean; phone: boolean }
  scrollX: number
  shown: PlacePin[]
  points: Map<string, Pt>
  areas: Map<string, { deg: number; r: number }>
  selectedId: string | null
  gate: string
  university: string
}) {
  const { size, scrollX, shown, points, areas, selectedId, gate, university } = args
  const { w, h, view, wide, phone } = size
  // The popover: photo on top, or a slim row on phones.
  const POP_W = phone ? 270 : 250
  const POP_H = phone ? 86 : 186
  const px = (p: Pt) => ({ x: (p.x / W) * w, y: (p.y / H) * h })
  const pans = w > view + 1
  // On phones, a label must not straddle the edge of what's on screen; it's re-placed as the map pans.
  const edges = pans ? [scrollX, scrollX + view] : []
  const taken: Box[] = []
  const free = (box: Box) => box.x > 0 && box.x + box.w < w && !edges.some((e) => box.x < e && e < box.x + box.w) && !taken.some((t) => hit(t, box))
  const g = px(GATE)
  taken.push({ x: g.x - 14, y: g.y - 14, w: 40 + gate.length * 9, h: 28 })
  taken.push({ x: (1390 / W) * w - 6, y: 0.47 * h - 6, w: university.length * 14 + 12, h: 30 })
  taken.push(pans ? { x: 0, y: 0, w, h: 72 } : { x: w - 330, y: 0, w: 330, h: 84 })
  taken.push(pans ? { x: 0, y: h - 84, w, h: 84 } : { x: w - 330, y: h - 130, w: 330, h: 60 })
  if (wide) taken.push({ x: 0, y: 0, w: 420, h }, { x: w - 400, y: h - 76, w: 400, h: 76 })
  shown.forEach((pin) => {
    const p = points.get(pin.place._id)
    if (p) taken.push({ x: px(p).x - 15, y: px(p).y - 15, w: 30, h: 30 })
  })

  let pop: { left: number; top: number } | null = null
  const sel = selectedId ? points.get(selectedId) : undefined
  if (sel && shown.some((pin) => pin.place._id === selectedId)) {
    const s = px(sel)
    // On phones the map pans to centre the picked pin, so keep the popover inside that view.
    const visLeft = pans ? Math.max(0, Math.min(w - view, focusOn(s.x, g.x, view) - view / 2)) : 0
    const minLeft = wide ? 432 : visLeft + 12
    const maxLeft = (pans ? visLeft + view : w) - POP_W - 12
    const minTop = pans ? 76 : 20
    const fit = (left: number, top: number): Box => ({
      x: Math.max(minLeft, Math.min(maxLeft, left)),
      y: Math.max(minTop, Math.min(h - POP_H - 12, top)),
      w: POP_W,
      h: POP_H,
    })
    // Try spots all round the pin and keep the nearest one that covers nothing.
    const own = { x: s.x - 20, y: s.y - 20, w: 40, h: 40 }
    taken.push(own)
    let best = fit(s.x - POP_W / 2, s.y - 26 - POP_H)
    let bestCost = Infinity
    for (let left = s.x - POP_W - 90; left <= s.x + 90; left += 15) {
      for (let top = s.y - POP_H - 90; top <= s.y + 90; top += 15) {
        const b = fit(left, top)
        const gapX = Math.max(b.x - s.x, s.x - (b.x + b.w), 0)
        const gapY = Math.max(b.y - s.y, s.y - (b.y + b.h), 0)
        const c = taken.filter((t) => hit(t, b)).length * 1000 + Math.hypot(gapX, gapY) + (gapY ? 0 : 8)
        if (c < bestCost) {
          best = b
          bestCost = c
        }
      }
    }
    pop = { left: best.x, top: best.y }
    taken.push(best)
  }

  const areaSpots = new Map<string, Pt>()
  areas.forEach(({ deg, r }, name) => {
    const bw = name.length * 12 + 8
    for (const [dr, dd] of [[75, 0], [-70, 0], [75, 12], [75, -12], [130, 0]]) {
      const c = px(polar(r + dr, deg + dd))
      const box = { x: c.x - bw / 2, y: c.y - 10, w: bw, h: 20 }
      if (free(box)) {
        taken.push(box)
        areaSpots.set(name, c)
        break
      }
    }
  })

  const ringSpots: { label: string; at: Pt }[] = []
  RINGS.forEach((m) => {
    const label = `${m} min`
    const bw = label.length * 10 + 8
    for (const deg of [180, 170, 190, 160, 200, 150, 210]) {
      const c = px(polar(radius(m), deg))
      const box = { x: c.x - bw / 2, y: c.y - 9, w: bw, h: 18 }
      if (free(box)) {
        taken.push(box)
        ringSpots.push({ label, at: c })
        break
      }
    }
  })

  const rank = (pin: PlacePin) => (pin.requests > 0 || pin.kind === 'viewing' || pin.kind === 'secured' ? 0 : 1)
  const chips = new Map<string, 'right' | 'left'>()
  ;[...shown].sort((a, b) => rank(a) - rank(b)).forEach((pin) => {
    const p = points.get(pin.place._id)
    if (!p || pin.place._id === selectedId) return
    const c = px(p)
    const cw = Math.min(200, pin.place.title.length * 7 + 24)
    const right = { x: c.x + 18, y: c.y - 14, w: cw, h: 28 }
    const left = { x: c.x - 18 - cw, y: c.y - 14, w: cw, h: 28 }
    for (const [side, box] of [['right', right], ['left', left]] as const) {
      if (free(box)) {
        taken.push(box)
        chips.set(pin.place._id, side)
        break
      }
    }
  })
  return { pop, areaSpots, ringSpots, chips }
}

function pinColour(pin: PlacePin) {
  if (pin.kind === 'viewing' || pin.requests > 0) return 'var(--mo-signal)'
  if (pin.kind === 'secured') return 'var(--sf-campus-ink)'
  if (pin.kind === 'check') return 'var(--ls-warn)'
  if (pin.kind === 'pending' || pin.kind === 'other') return 'var(--sf-map-muted)'
  return 'var(--sf-map-ink)'
}

function status(pin: PlacePin, o: Overview): { text: string; tone: string } {
  const p = pin.place
  if (o.isStudent) {
    if (pin.kind === 'secured') return { text: pin.viewing ? `Deposit held · viewing ${formatWhen(pin.viewing.requested_date, o.now)}` : 'Deposit held until move-in', tone: 'tr-ok' }
    if (pin.kind === 'viewing' && pin.viewing) {
      const confirmed = pin.viewing.status === 'confirmed'
      return { text: `Viewing ${formatWhen(pin.viewing.requested_date, o.now)}${confirmed ? '' : ' · waiting'}`, tone: confirmed ? 'tr-sig' : 'tr-wait' }
    }
    return { text: `Saved${p.price_per_year ? ` · ${money(p.price_per_year)}` : ''}`, tone: '' }
  }
  if (pin.requests > 0) return { text: `${pin.requests} viewing request${pin.requests === 1 ? '' : 's'} waiting`, tone: 'tr-sig' }
  if (pin.kind === 'check') return { text: 'Needs a fresh availability check', tone: 'tr-wait' }
  if (pin.kind === 'live') return { text: `Live · ${p.views || 0} views · ${money(p.price_per_year)}`, tone: '' }
  if (pin.kind === 'pending') return { text: p.fee_paid ? 'In review' : 'Awaiting listing fee', tone: 'tr-wait' }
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

export default function MapRoom() {
  const o = useOverview()
  const [filter, setFilter] = useState<Filter>('all')
  const [picked, setPicked] = useState<string | null>(null)
  const { points, areas } = useMemo(() => layout(o.pins), [o.pins])
  const scroller = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0, view: 0, wide: true, phone: false })
  const [scrollX, setScrollX] = useState(0)

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const measure = () =>
      setSize({ w: el.clientWidth, h: el.clientHeight, view: scroller.current?.clientWidth ?? el.clientWidth, wide: window.matchMedia('(min-width: 1024px)').matches, phone: window.matchMedia('(max-width: 767px)').matches })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [o.user])

  const shown = o.pins.filter((pin) => matches(pin, filter))
  const lead = o.isStudent
    ? o.pins.find((p) => p.viewing && p.place._id === o.next?.listing_id?._id) || o.pins.find((p) => p.kind === 'secured') || o.pins[0]
    : [...o.pins].sort((a, b) => b.requests - a.requests)[0]
  const selectedId = picked ?? lead?.place._id ?? null
  const selected = o.pins.find((p) => p.place._id === selectedId)
  const at = selected ? points.get(selected.place._id) : undefined
  const university = (mostCommon(o.pins.map((p) => p.place.nearest_university)) || 'Campus').toUpperCase()
  const gate = mostCommon(o.pins.map((p) => p.place.nearest_gate)) || 'Main gate'
  const loading = o.isStudent ? o.loading.viewings || o.loading.saved : o.loading.listings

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

  const text = size.w ? placeText({ size, scrollX, shown, points, areas, selectedId, gate, university }) : null

  // On phones the map is wider than the screen and pans sideways: keep the picked room in view.
  const focusX = at ? focusOn((at.x / W) * size.w, (GATE.x / W) * size.w, size.view) : 0
  useEffect(() => {
    const el = scroller.current
    if (el && size.w > size.view + 1 && focusX) el.scrollTo({ left: focusX - size.view / 2, behavior: 'smooth' })
  }, [focusX, size.w, size.view])

  if (!o.user) return null

  const routeTo = at ? `M${at.x} ${at.y} Q${(at.x + GATE.x) / 2} ${Math.min(at.y, GATE.y) - 60} ${GATE.x} ${GATE.y}` : ''

  return (
    <div className="tr">
      <div className="tr-map">
        <div className="tr-map-scroll" ref={scroller} onScroll={(e) => setScrollX(e.currentTarget.scrollLeft)}>
          <div className="tr-map-canvas" ref={canvas}>
            <svg className="bg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
              <g stroke="var(--sf-map-grid)" strokeWidth="2" fill="none">
                {Array.from({ length: 14 }).map((_, i) => <path key={`h${i}`} d={`M0 ${i * 66 + 24} L${W} ${i * 66 + 24 + (i % 3) * 12}`} />)}
                {Array.from({ length: 20 }).map((_, i) => <path key={`v${i}`} d={`M${i * 84 + 10} 0 L${i * 84 + 26 - (i % 4) * 8} ${H}`} />)}
              </g>
              <g stroke="var(--sf-map-road)" fill="none" strokeLinecap="round">
                <path d="M0 640 C420 600 760 700 1160 640" strokeWidth="14" />
                <path d="M560 0 C600 300 540 600 620 900" strokeWidth="10" />
                <path d="M0 300 C320 280 760 340 1160 330" strokeWidth="8" />
              </g>
              <path d="M1180 120 L1600 90 L1600 830 L1210 790 L1160 600 Z" fill="var(--sf-campus)" stroke="var(--sf-campus-edge)" strokeWidth="2" />
              <g stroke="var(--sf-map-ink)" strokeOpacity="0.12" fill="none" strokeDasharray="6 12" strokeWidth="2">
                {RINGS.map((m) => <ellipse key={m} cx={GATE.x} cy={GATE.y} rx={radius(m)} ry={radius(m)} />)}
              </g>
              {routeTo ? <path d={routeTo} stroke="var(--mo-signal)" strokeWidth="4" strokeDasharray="2 10" strokeLinecap="round" fill="none" /> : null}
            </svg>

            <span className="tr-map-area" style={{ left: `${(1390 / W) * 100}%`, top: '47%', color: 'var(--sf-campus-ink)', letterSpacing: '.22em', fontSize: 14 }}>{university}</span>
            {text?.ringSpots.map((r) => (
              <span key={r.label} className="tr-map-area tr-map-ring" style={{ left: r.at.x, top: r.at.y, transform: 'translate(-50%, -50%)' }}>{r.label}</span>
            ))}
            {text ? [...text.areaSpots.entries()].map(([name, c]) => (
              <span key={name} className="tr-map-area" style={{ left: c.x, top: c.y, transform: 'translate(-50%, -50%)' }}>{name}</span>
            )) : null}
            <span className="tr-pin" style={{ left: `${(GATE.x / W) * 100}%`, top: `${(GATE.y / H) * 100}%`, cursor: 'default' }}>
              <span className="tr-dot" style={{ background: 'var(--sf-campus-ink)' }} />
              <span className="tr-lbl" style={{ color: 'var(--sf-campus-ink)' }}>{gate}</span>
            </span>

            {shown.map((pin) => {
              const p = points.get(pin.place._id)
              if (!p) return null
              const on = pin.place._id === selectedId
              const side = text?.chips.get(pin.place._id)
              return (
                <button
                  key={pin.place._id}
                  type="button"
                  className={`tr-pin${on ? ' on' : ''}${side === 'left' ? ' flip' : ''}`}
                  style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}
                  onClick={() => setPicked(pin.place._id)}
                  aria-label={`${pin.place.title}, ${pin.place.distance_minutes} minutes from the gate`}
                  aria-pressed={on}
                >
                  <span className="tr-dot" style={{ background: pinColour(pin) }}>{pin.requests > 0 ? <b>{pin.requests}</b> : null}</span>
                  {on ? null : <span className={`chip${side ? ' show' : ''}`}>{pin.place.title}</span>}
                </button>
              )
            })}

            {selected && text?.pop ? (
              <Link
                href={o.isStudent ? `/listings/${selected.place._id}` : selected.requests > 0 ? '/dashboard/viewings' : `/listings/${selected.place._id}`}
                className="tr-pop"
                style={{ left: text.pop.left, top: text.pop.top }}
              >
                <Photo src={selected.place.photos?.[0]} alt="" />
                <span className="block px-3.5 pb-3 pt-2.5">
                  <span className="tr-row-t" style={{ fontSize: 14, fontWeight: 600 }}>{selected.place.title}</span>
                  <span className={`tr-row-s ${status(selected, o).tone}`}>{status(selected, o).text}</span>
                  <span className="tr-row-s">{selected.place.distance_minutes} min walk to {selected.place.nearest_gate || gate} →</span>
                </span>
              </Link>
            ) : null}
          </div>
        </div>

        <div className="tr-map-top">
          <Link href="/messages" className="tr-ghost">Messages{o.conversations.length ? <span className="tr-sig">{o.conversations.length}</span> : null}</Link>
          {o.isStudent ? <Link href="/listings" className="tr-btn">Find rooms</Link> : <Link href="/dashboard/listings/new" className="tr-btn">New listing</Link>}
        </div>

        <p className="tr-map-note tr-lbl">Not to scale. Rooms sit at their walking minutes from {gate}.</p>
      </div>

      <aside className="tr-panel" aria-label={o.isStudent ? 'Your places' : 'Your listings'}>
        <p className="tr-lbl">{todayLabel()}</p>
        <h1 className="mt-2 text-[30px] font-semibold leading-[1.05] tracking-[-0.035em]">{greeting(o.user.full_name)}</h1>
        <p className="mt-2 text-[15px] leading-snug text-ink-muted">{sub}</p>

        <div className="tr-chips" role="group" aria-label="Show">
          {chips.map((c) => (
            <button key={c.key} type="button" aria-pressed={filter === c.key} onClick={() => setFilter(c.key)}>{c.label}</button>
          ))}
        </div>

        <div className="tr-panel-list">
          {loading ? (
            <Skeleton rows={4} />
          ) : shown.length === 0 ? (
            <p className="tr-empty">
              {o.pins.length === 0
                ? o.isStudent ? <>Nothing here yet. <Link href="/listings">Find rooms near your school</Link></> : <>No listings yet. <Link href="/dashboard/listings/new">Create your first</Link></>
                : 'Nothing in this filter.'}
            </p>
          ) : (
            shown.map((pin) => {
              const s = status(pin, o)
              return (
                <button key={pin.place._id} type="button" className="tr-item" aria-pressed={pin.place._id === selectedId} onClick={() => setPicked(pin.place._id)}>
                  <span className="tr-thumb"><Photo src={pin.place.photos?.[0]} alt="" /></span>
                  <span className="tr-row-main">
                    <span className="tr-row-t" style={{ fontSize: 14 }}>{pin.place.title}</span>
                    <span className={`tr-row-s ${s.tone}`}>{s.text}</span>
                  </span>
                  <span className="tr-tag" style={{ color: 'var(--sp-ink)' }}>{pin.place.distance_minutes !== undefined ? `${pin.place.distance_minutes} min` : '–'}</span>
                </button>
              )
            })
          )}
        </div>

        {selected ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {o.isStudent ? (
              <>
                <Link href={`/listings/${selected.place._id}`} className="tr-btn">See the place</Link>
                {selected.viewing ? <Link href="/dashboard/viewings" className="tr-ghost">Viewing details</Link> : null}
              </>
            ) : (
              <>
                {selected.requests > 0 ? <Link href="/dashboard/viewings" className="tr-btn">Answer requests</Link> : <Link href={`/listings/${selected.place._id}`} className="tr-btn">See it live</Link>}
                <Link href={`/dashboard/listings/${selected.place._id}/edit`} className="tr-ghost">Edit</Link>
              </>
            )}
          </div>
        ) : null}

        <div className="mt-4"><FootStrip o={o} /></div>
      </aside>

      <LayoutSwitch current="map" />
    </div>
  )
}
