// Where each school's campus sits, for the maps (the dashboard's Map room and the pin step when listing).
// Campus points come from Wikipedia and OpenStreetMap (via unirank, latitude.to and mapcarta). Most gates
// aren't mapped yet, so a room without a pin is placed approximately: its walking minutes are counted out
// from the campus edge, on the town side.

export interface LatLng {
  lat: number
  lng: number
}

interface CampusGeo extends LatLng {
  code: string
  // Rough distance from the centre to the gates, in km.
  edgeKm: number
  // Compass bearings (0 = north, clockwise) where student housing lies, so approximate pins stay off
  // lagoons and the far side of campus.
  town: [number, number]
}

export const CAMPUS_GEO: Record<string, CampusGeo> = {
  UNILAG: { code: 'UNILAG', lat: 6.5158, lng: 3.3898, edgeKm: 0.6, town: [195, 350] },
  UI: { code: 'UI', lat: 7.4433, lng: 3.9003, edgeKm: 1.0, town: [0, 360] },
  ABU: { code: 'ABU', lat: 11.1548, lng: 7.6545, edgeKm: 1.4, town: [0, 360] },
  OAU: { code: 'OAU', lat: 7.5183, lng: 4.5228, edgeKm: 1.4, town: [0, 360] },
  UNN: { code: 'UNN', lat: 6.8652, lng: 7.4073, edgeKm: 0.9, town: [0, 360] },
  LASU: { code: 'LASU', lat: 6.467, lng: 3.183, edgeKm: 0.8, town: [0, 360] },
  UNIBEN: { code: 'UNIBEN', lat: 6.4003, lng: 5.6101, edgeKm: 0.8, town: [0, 360] },
  UNIPORT: { code: 'UNIPORT', lat: 4.9026, lng: 6.9206, edgeKm: 1.0, town: [0, 360] },
  // FUTA is anchored on its North Gate, so there's no campus edge to add.
  FUTA: { code: 'FUTA', lat: 7.3071, lng: 5.1398, edgeKm: 0, town: [0, 360] },
  FUTMINNA: { code: 'FUTMINNA', lat: 9.5342, lng: 6.4528, edgeKm: 1.2, town: [0, 360] },
}

export const NIGERIA_CENTER = { lat: 9.08, lng: 8.68 }

// Pins are only accepted inside Nigeria (the server checks the same bounds).
export function insideNigeria(point?: Partial<LatLng> | null): point is LatLng {
  return Boolean(
    point &&
      Number.isFinite(point.lat) &&
      Number.isFinite(point.lng) &&
      point.lat! >= 4 && point.lat! <= 14 &&
      point.lng! >= 2.5 && point.lng! <= 15
  )
}

export function campusFor(university?: string | null) {
  if (!university) return undefined
  const key = university.trim().toUpperCase()
  return CAMPUS_GEO[key] ?? Object.values(CAMPUS_GEO).find((c) => key.split(/[^A-Z0-9]+/).includes(c.code))
}

function hash(text: string) {
  let h = 0
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0
  return h
}

// The point `km` away from `from` on a compass bearing. Distances here are a few km, so a flat-earth step is exact enough.
export function offset(from: LatLng, km: number, bearing: number): LatLng {
  const rad = (bearing * Math.PI) / 180
  return {
    lat: from.lat + (km * Math.cos(rad)) / 110.574,
    lng: from.lng + (km * Math.sin(rad)) / (111.32 * Math.cos((from.lat * Math.PI) / 180)),
  }
}

// About 65 m of straight line per minute of walking (roughly 5 km/h, less for winding streets).
const KM_PER_MINUTE = 0.065

// Where to show a room the lister hasn't pinned yet: its walking minutes out from the campus edge,
// in a direction that keeps rooms from the same area together. `nth` spreads rooms that share an area.
export function approxSpot(
  place: { nearest_university?: string; distance_minutes?: number; address?: string },
  area: string,
  nth = 0
): LatLng | null {
  const campus = campusFor(place.nearest_university)
  if (!campus) return null
  const [from, to] = campus.town
  const span = (to - from + 360) % 360 || 360
  const base = from + (hash(area.toLowerCase() || 'nearby') % Math.max(1, Math.round(span)))
  const spread = nth === 0 ? 0 : Math.ceil(nth / 2) * 9 * (nth % 2 ? 1 : -1)
  const km = campus.edgeKm + Math.min(place.distance_minutes ?? 10, 45) * KM_PER_MINUTE
  return offset(campus, km, (base + spread + 360) % 360)
}

// Free vector map tiles from OpenFreeMap (no key, commercial use allowed), styled for each theme.
export function mapStyleUrl(theme: 'light' | 'dark') {
  return theme === 'light' ? 'https://tiles.openfreemap.org/styles/positron' : 'https://tiles.openfreemap.org/styles/dark'
}
