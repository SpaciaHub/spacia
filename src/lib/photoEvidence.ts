export const areas = {
  bedroom: 'Bedroom',
  bathroom: 'Bathroom',
  kitchen: 'Kitchen',
  entrance: 'Compound / entrance',
  water_source: 'Water source',
  meter: 'Meter / power',
}

export type PhotoArea = keyof typeof areas
export const areaKeys = Object.keys(areas) as PhotoArea[]
export interface Scan {
  provider: string
  evidence?: { photo: number; detected: string[] }[]
}

export function photoEvidence(listing: { photos?: string[]; ai_proof?: Scan }) {
  const scan = listing.ai_proof
  const found = new Map<PhotoArea, number>()
  if (scan?.provider !== 'openai') return found
  for (const row of scan.evidence ?? []) {
    if (!Number.isInteger(row.photo) || !listing.photos?.[row.photo - 1]) continue
    for (const key of areaKeys) {
      if (row.detected.includes(key) && !found.has(key)) found.set(key, row.photo)
    }
  }
  return found
}
