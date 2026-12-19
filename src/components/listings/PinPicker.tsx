'use client'

import { useEffect, useRef, useState } from 'react'
import type { Map as MapLibreMap, Marker } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useTheme } from '@/context/ThemeContext'
import { campusFor, NIGERIA_CENTER, insideNigeria, mapStyleUrl, type LatLng } from '@/lib/campus-geo'

// The map pin step of the listing form: tap the building, drag to fine-tune, or use your phone's location
// when you're standing at the property. Optional; listings without a pin show an approximate spot.

type MapLibre = typeof import('maplibre-gl')

export default function PinPicker({
  university,
  value,
  onChange,
}: {
  university?: string
  value: LatLng | null
  onChange: (next: LatLng | null) => void
}) {
  const { theme } = useTheme()
  const holder = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<MapLibreMap | null>(null)
  const lib = useRef<MapLibre | null>(null)
  const marker = useRef<Marker | null>(null)
  const styleRef = useRef('')
  const [note, setNote] = useState('')
  const [locating, setLocating] = useState(false)

  function choose(point: LatLng) {
    if (!insideNigeria(point)) {
      setNote('That spot is outside Nigeria. Pin the property itself.')
      return
    }
    setNote('')
    latest.current.onChange({ lat: Number(point.lat.toFixed(6)), lng: Number(point.lng.toFixed(6)) })
  }

  // Map events outlive a render, so they read the latest props through this ref.
  const latest = useRef({ value, university, theme, onChange, choose })
  useEffect(() => {
    latest.current = { value, university, theme, onChange, choose }
  })

  // Create the map once.
  useEffect(() => {
    const el = holder.current
    if (!el) return
    let cancelled = false
    let created: MapLibreMap | undefined
    import('maplibre-gl').then((loaded) => {
      if (cancelled) return
      lib.current = loaded
      const { value: start, university: school, theme: mode } = latest.current
      const centre = start ?? campusFor(school) ?? NIGERIA_CENTER
      styleRef.current = mapStyleUrl(mode)
      const m = new loaded.Map({
        container: el,
        style: styleRef.current,
        center: [centre.lng, centre.lat],
        zoom: start ? 16.5 : centre === NIGERIA_CENTER ? 5 : 14.5,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        // The form scrolls, so the map only zooms with Ctrl or two fingers.
        cooperativeGestures: true,
      })
      created = m
      m.touchZoomRotate.disableRotation()
      m.addControl(new loaded.NavigationControl({ showCompass: false }), 'bottom-right')
      // The map is small, so its credits start folded behind their (i) button.
      m.once('idle', () => el.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show'))
      m.on('click', (e) => latest.current.choose({ lat: e.lngLat.lat, lng: e.lngLat.lng }))
      setMap(m)
    })
    return () => {
      cancelled = true
      marker.current = null
      created?.remove()
    }
  }, [])

  // Keep the pin on the map in step with the form.
  useEffect(() => {
    if (!map || !lib.current) return
    if (!value) {
      marker.current?.remove()
      marker.current = null
      return
    }
    if (!marker.current) {
      const dot = document.createElement('div')
      dot.style.cssText = 'width:26px;height:26px;border-radius:50%;background:#ff5a2c;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.45);cursor:grab'
      const m = new lib.current.Marker({ element: dot, draggable: true }).setLngLat([value.lng, value.lat]).addTo(map)
      m.on('dragend', () => {
        const at = m.getLngLat()
        latest.current.choose({ lat: at.lat, lng: at.lng })
      })
      marker.current = m
    } else {
      marker.current.setLngLat([value.lng, value.lat])
    }
  }, [map, value])

  // Until something is pinned, follow the school picked in the form.
  useEffect(() => {
    const campus = campusFor(university) ?? NIGERIA_CENTER
    if (map && !latest.current.value) map.jumpTo({ center: [campus.lng, campus.lat], zoom: campus === NIGERIA_CENTER ? 5 : 14.5 })
  }, [map, university])

  useEffect(() => {
    const url = mapStyleUrl(theme)
    if (map && styleRef.current !== url) {
      styleRef.current = url
      map.setStyle(url)
    }
  }, [map, theme])

  function locate() {
    if (!navigator.geolocation) {
      setNote('This browser can’t share your location. Tap the map instead.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        choose(here)
        if (insideNigeria(here)) map?.easeTo({ center: [here.lng, here.lat], zoom: 17 })
      },
      () => {
        setLocating(false)
        setNote('Couldn’t get your location. Tap the map instead.')
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  return (
    <div id="map-pin" className="scroll-mt-24 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 sm:p-4">
      <h3 className="mb-1 text-sm font-semibold text-white">Map pin</h3>
      <p className="mb-3 text-xs text-zinc-500">
        Tap the building&rsquo;s entrance on the map, then drag the pin to fine-tune. Students see the exact spot on their map.
      </p>
      <div ref={holder} className="sp-map h-64 w-full overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 sm:h-72" />
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <button type="button" onClick={locate} disabled={locating} className="rounded-lg border border-zinc-700 px-3 py-2 text-zinc-200 transition-colors hover:border-zinc-500 disabled:opacity-60">
          {locating ? 'Finding you…' : 'Use my current location'}
        </button>
        {value ? (
          <button type="button" onClick={() => onChange(null)} className="rounded-lg border border-zinc-700 px-3 py-2 text-zinc-200 transition-colors hover:border-zinc-500">
            Remove pin
          </button>
        ) : null}
        <span className="text-zinc-500">{value ? `Pinned at ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}` : 'Not pinned yet'}</span>
      </div>
      {note ? <p className="mt-2 text-xs text-amber-400">{note}</p> : null}
    </div>
  )
}
