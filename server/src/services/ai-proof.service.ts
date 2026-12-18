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

function clampScore(score: number) {
  return Math.max(0, Math.min(100, Math.round(score)))
}

function statusFromScore(score: number): ProofStatus {
  if (score >= 76) return 'pass'
  if (score >= 46) return 'review'
  return 'fail'
}

// An upload count or a lister's checklist is not evidence of what is in the images.
function manualReview(): AiProofResult {
  return {
    score: 0, status: 'review', provider: 'heuristic',
    detected: [], missing: [], matched_amenities: [], unverified_amenities: [], warnings: [],
    summary: 'Photo analysis unavailable. Review photos manually.',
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
  if (!photos.length) return null

  const claimedProof = Object.entries(listing.room_proof ?? {})
    .filter(([, value]) => Boolean(value))
    .map(([key]) => PROOF_LABELS[key] ?? key)
  const amenities = listing.amenities ?? []

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST', signal: AbortSignal.timeout(10000),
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

  if (!response.ok) return null

  const data = await response.json() as any
  const parsed = safeJson(data.choices?.[0]?.message?.content ?? '{}')
  if (!Number.isFinite(parsed?.score) || parsed.score < 0 || parsed.score > 100 ||
      !Array.isArray(parsed.detected) || !Array.isArray(parsed.warnings)) return null
  const score = clampScore(parsed.score)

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

  try {
    return await openAiAnalysis(listingLike) ?? manualReview()
  } catch {
    return manualReview()
  }
}

export async function analyzeListingMedia(listingId: string) {
  const listing = await Listing.findById(listingId)
  if (!listing) return null

  const result = await analyzeUploadedPhotos(listing.photos ?? [], {
    room_proof: listing.room_proof,
    amenities: listing.amenities,
  })
  // A temporary outage must not overwrite a completed assessment.
  if (result.provider === 'heuristic' && listing.ai_proof?.provider === 'openai') return listing

  return Listing.findOneAndUpdate(
    { _id: listing._id, photos: listing.photos, updatedAt: listing.updatedAt },
    { ai_proof: result, ...(result.provider === 'openai' && result.status === 'fail' ? { suspicious: true } : {}) },
    { new: true }
  )
}
