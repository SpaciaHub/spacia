// Shared by the API and the browser's fallback score. Each area counts once.
export const photoWeights = { bedroom: 3, bathroom: 3, kitchen: 2, entrance: 2, water_source: 3, meter: 2 } as const
export type PhotoArea = keyof typeof photoWeights
export const photoAreas = Object.keys(photoWeights) as PhotoArea[]
export interface PhotoEvidence {
  photo: number
  detected: PhotoArea[]
}

export function photoEvidence(listing: {
  photos?: string[]
  ai_proof?: { provider?: string; evidence?: { photo: number; detected: string[] }[] }
}) {
  const proof = listing.ai_proof
  const seen = new Map<PhotoArea, number>()
  if (proof?.provider !== 'openai') return seen
  for (const item of proof.evidence ?? []) {
    if (!Number.isInteger(item.photo) || !listing.photos?.[item.photo - 1]) continue
    for (const key of photoAreas) {
      if (item.detected.includes(key) && !seen.has(key)) seen.set(key, item.photo)
    }
  }
  return seen
}

export function photoPoints(evidence: ReadonlyMap<PhotoArea, number>) {
  return photoAreas.reduce((total, key) => total + (evidence.has(key) ? photoWeights[key] : 0), 0)
}
