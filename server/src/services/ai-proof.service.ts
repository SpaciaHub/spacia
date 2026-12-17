import Listing from '../models/Listing'

type ProofStatus = 'not_run' | 'pass' | 'review' | 'fail'
type ProofProvider = 'openai' | 'heuristic'

interface AiProofResult {
  score: number
  status: ProofStatus
  provider: ProofProvider
  detected: string[]
  missing: string[]
  matched_amenities: string[]
  unverified_amenities: string[]
  warnings: string[]
  summary: string
  analyzed_at: Date
}

const PROOF_LABELS: Record<string, string> = {
  bedroom: 'bedroom',
  bathroom: 'bathroom',
  kitchen: 'kitchen',
  entrance: 'compound/entrance',
  water_source: 'water source',
  meter: 'meter/power setup',
}

const AMENITY_HINTS: Record<string, string[]> = {
  generator: ['generator', 'power generator'],
  wifi: ['router', 'wifi router', 'internet router'],
  'running water': ['tap', 'sink', 'shower', 'water source'],
  cctv: ['cctv', 'security camera'],
  security: ['gate', 'security post', 'guard', 'compound entrance'],
  parking: ['parking', 'car park', 'driveway'],
}

function clampScore(score: number) {
  return Math.max(0, Math.min(100, Math.round(score)))
}

function statusFromScore(score: number): ProofStatus {
  if (score >= 76) return 'pass'
  if (score >= 46) return 'review'
  return 'fail'
}

function normalize(item: string) {
  return item.trim().toLowerCase()
}

function fallbackAnalysis(listing: any, reason?: string): AiProofResult {
  const photos = Array.isArray(listing.photos) ? listing.photos : []
  const detected = Object.entries(listing.room_proof ?? {})
    .filter(([, value]) => Boolean(value))
    .map(([key]) => PROOF_LABELS[key] ?? key)
  const claimedProof = Object.keys(PROOF_LABELS)
  const missing = claimedProof
    .filter((key) => !Boolean(listing.room_proof?.[key]))
    .map((key) => PROOF_LABELS[key])
  const amenities = (listing.amenities ?? []).map(normalize)
  const matchedAmenities = amenities.filter((amenity: string) => {
    const hints = AMENITY_HINTS[amenity] ?? [amenity]
    return detected.some((item) => hints.some((hint) => item.includes(hint)))
  })
  const unverifiedAmenities = amenities.filter((amenity: string) => !matchedAmenities.includes(amenity))
  const warnings: string[] = []

  if (photos.length < 5) warnings.push('Fewer than 5 listing photos uploaded')
  if (missing.includes('bathroom')) warnings.push('Bathroom proof is missing')
  if (missing.includes('compound/entrance')) warnings.push('Entrance or compound proof is missing')
  if (unverifiedAmenities.length) warnings.push(`${unverifiedAmenities.length} claimed amenity signal${unverifiedAmenities.length === 1 ? '' : 's'} need admin review`)
  if (reason) warnings.push(reason)

  const score = clampScore(
    20 +
    Math.min(30, photos.length * 6) +
    detected.length * 7 -
    unverifiedAmenities.length * 4 -
    warnings.length * 3
  )

  return {
    score,
    status: statusFromScore(score),
    provider: 'heuristic',
    detected,
    missing,
    matched_amenities: matchedAmenities,
    unverified_amenities: unverifiedAmenities,
    warnings,
    summary: photos.length
      ? `Checked ${photos.length} photo${photos.length === 1 ? '' : 's'} against listing proof claims. ${detected.length}/6 proof areas are marked as shown.`
      : 'No listing photos were available for AI proof analysis.',
    analyzed_at: new Date(),
  }
}

function safeJson(text: string) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1]
  const raw = fenced ?? text
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start === -1 || end === -1) throw new Error('AI response was not JSON')
  return JSON.parse(raw.slice(start, end + 1))
}

async function openAiAnalysis(listing: any): Promise<AiProofResult | null> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) return null

  const photos = (listing.photos ?? []).slice(0, 8)
  if (!photos.length) return fallbackAnalysis(listing, 'Vision model skipped because no photos were uploaded')

  const claimedProof = Object.entries(listing.room_proof ?? {})
    .filter(([, value]) => Boolean(value))
    .map(([key]) => PROOF_LABELS[key] ?? key)
  const amenities = listing.amenities ?? []

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.OPENAI_VISION_MODEL || 'gpt-4o-mini',
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'You are Spacia AI Proof, a conservative student-housing media verifier. Only mark items detected when they are visibly supported by the images. Return strict JSON.',
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: `Analyze these rental listing photos. Claimed proof: ${claimedProof.join(', ') || 'none'}. Claimed amenities: ${amenities.join(', ') || 'none'}. Return JSON with keys: detected (array), missing (array), matched_amenities (array), unverified_amenities (array), warnings (array), summary (string), score (0-100). Be strict; do not infer hidden amenities.`,
            },
            ...photos.map((url: string) => ({
              type: 'image_url',
              image_url: { url, detail: 'low' },
            })),
          ],
        },
      ],
    }),
  })

  if (!response.ok) {
    const body = await response.text().catch(() => '')
    throw new Error(`Vision provider failed: ${response.status} ${body.slice(0, 160)}`)
  }

  const data = await response.json() as any
  const parsed = safeJson(data.choices?.[0]?.message?.content ?? '{}')
  const score = clampScore(Number(parsed.score ?? 0))

  return {
    score,
    status: statusFromScore(score),
    provider: 'openai',
    detected: Array.isArray(parsed.detected) ? parsed.detected.map(String) : [],
    missing: Array.isArray(parsed.missing) ? parsed.missing.map(String) : [],
    matched_amenities: Array.isArray(parsed.matched_amenities) ? parsed.matched_amenities.map(String) : [],
    unverified_amenities: Array.isArray(parsed.unverified_amenities) ? parsed.unverified_amenities.map(String) : [],
    warnings: Array.isArray(parsed.warnings) ? parsed.warnings.map(String) : [],
    summary: String(parsed.summary || 'AI proof analysis completed.'),
    analyzed_at: new Date(),
  }
}

export async function analyzeUploadedPhotos(photos: string[], context: any = {}) {
  const listingLike = {
    photos,
    room_proof: context.room_proof ?? {},
    amenities: context.amenities ?? [],
  }

  let result: AiProofResult
  try {
    result = await openAiAnalysis(listingLike) ?? fallbackAnalysis(listingLike)
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Vision provider failed'
    result = fallbackAnalysis(listingLike, reason)
  }

  return result
}

export async function analyzeListingMedia(listingId: string) {
  const listing = await Listing.findById(listingId)
  if (!listing) return null

  let result: AiProofResult
  try {
    result = await analyzeUploadedPhotos(listing.photos ?? [], {
      room_proof: listing.room_proof,
      amenities: listing.amenities,
    })
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Vision provider failed'
    result = fallbackAnalysis(listing.toObject(), reason)
  }

  return Listing.findOneAndUpdate(
    { _id: listing._id, photos: listing.photos, updatedAt: listing.updatedAt },
    { ai_proof: result, ...(result.status === 'fail' ? { suspicious: true } : {}) },
    { new: true }
  )
}
