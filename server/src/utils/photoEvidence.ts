export const photoAreas = ['bedroom', 'bathroom', 'kitchen', 'entrance', 'water_source', 'meter'] as const
export type PhotoArea = typeof photoAreas[number]
export interface PhotoEvidence {
  photo: number
  detected: PhotoArea[]
}

export function proofCount(listing: {
  photos?: string[]
  ai_proof?: { provider?: string; evidence?: { photo: number; detected: string[] }[] }
}) {
  const proof = listing.ai_proof
  if (proof?.provider !== 'openai') return 0
  const seen = new Set<string>()
  for (const item of proof.evidence ?? []) {
    if (!Number.isInteger(item.photo) || !listing.photos?.[item.photo - 1]) continue
    for (const key of photoAreas) if (item.detected.includes(key)) seen.add(key)
  }
  return seen.size
}
