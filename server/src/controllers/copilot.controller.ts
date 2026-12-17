import { Request, Response } from 'express'
import Listing from '../models/Listing'
import { publicListings } from '../services/publication'

const UNIVERSITY_ALIASES: Record<string, string> = {
  unilag: 'UNILAG',
  'university of lagos': 'UNILAG',
  lagos: 'UNILAG',
  ui: 'UI',
  'university of ibadan': 'UI',
  ibadan: 'UI',
  abu: 'ABU',
  'ahmadu bello': 'ABU',
  zaria: 'ABU',
  unn: 'UNN',
  nsukka: 'UNN',
  oau: 'OAU',
  obafemi: 'OAU',
  'obafemi awolowo': 'OAU',
  ife: 'OAU',
  'ile ife': 'OAU',
  'ile-ife': 'OAU',
  lasu: 'LASU',
  'lagos state university': 'LASU',
  futa: 'FUTA',
  'federal university of technology akure': 'FUTA',
  akure: 'FUTA',
}

const PROPERTY_ALIASES: Array<{ words: string[]; value: string; label: string }> = [
  { words: ['self contain', 'self-contain', 'selfcontained'], value: 'self_contain', label: 'self-contain' },
  { words: ['mini flat', 'miniflat'], value: 'mini_flat', label: 'mini flat' },
  { words: ['single room', 'room'], value: 'single_room', label: 'single room' },
  { words: ['shared'], value: 'shared_room', label: 'shared room' },
  { words: ['flat', 'apartment'], value: 'flat', label: 'flat' },
]

function parseBudget(text: string) {
  const compact = text.toLowerCase().replace(/,/g, '')
  const matches = compact.matchAll(/(?:under|below|less than|max|budget|ngn|n)?\s*(\d+(?:\.\d+)?)\s*(k|m|million|thousand)?/g)

  for (const match of matches) {
    const raw = Number(match[1])
    if (!raw) continue
    const unit = match[2]
    const value = unit === 'm' || unit === 'million'
      ? raw * 1_000_000
      : unit === 'k' || unit === 'thousand'
      ? raw * 1_000
      : raw

    if (value >= 50_000) return Math.round(value)
  }

  return undefined
}

function parsePreferences(prompt: string) {
  const text = prompt.toLowerCase()
  const university = Object.entries(UNIVERSITY_ALIASES)
    .sort(([a], [b]) => b.length - a.length)
    .find(([key]) => new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(text))?.[1]
  const property = PROPERTY_ALIASES.find((item) => item.words.some((word) => text.includes(word)))
  const noAgency = /no agency|without agency|direct landlord|direct owner|no agent/.test(text)
  const verifiedOnly = /verified|safe|trusted|legit/.test(text)
  const tourWanted = /360|3d|virtual|matterport|tour/.test(text)
  const femaleOnly = /female|girls|woman|women/.test(text)
  const maleOnly = /male|boys|man|men/.test(text) && !femaleOnly
  const maxDistanceMatch = text.match(/(\d+)\s*(?:min|minute|minutes)/)

  return {
    budget: parseBudget(prompt),
    university,
    propertyType: property?.value,
    propertyLabel: property?.label,
    noAgency,
    verifiedOnly,
    tourWanted,
    genderPolicy: femaleOnly ? 'female_only' : maleOnly ? 'male_only' : undefined,
    maxDistance: maxDistanceMatch ? Number(maxDistanceMatch[1]) : undefined,
  }
}

function proofCount(listing: any) {
  return Object.values(listing.room_proof ?? {}).filter(Boolean).length
}

function scoreListing(listing: any, prefs: ReturnType<typeof parsePreferences>) {
  const reasons: string[] = []
  const cautions: string[] = []
  let score = 35

  if (prefs.university && listing.nearest_university === prefs.university) {
    score += 18
    reasons.push(`Matches ${prefs.university}`)
  } else if (prefs.university) {
    score -= 18
    cautions.push(`Different school area: ${listing.nearest_university}`)
  }

  if (prefs.propertyType && listing.property_type === prefs.propertyType) {
    score += 14
    reasons.push(`Matches ${prefs.propertyLabel}`)
  } else if (prefs.propertyType) {
    score -= 6
  }

  const totalCost = listing.total_move_in_cost || listing.price_per_year
  if (prefs.budget && totalCost <= prefs.budget) {
    score += 16
    reasons.push(`Within ${prefs.budget.toLocaleString('en-NG')} total move-in budget`)
  } else if (prefs.budget) {
    score -= 16
    cautions.push(`Above budget by ${(totalCost - prefs.budget).toLocaleString('en-NG')}`)
  }

  if (prefs.noAgency && (listing.agency_fee || 0) === 0) {
    score += 12
    reasons.push('No agency fee')
  } else if (prefs.noAgency) {
    score -= 10
    cautions.push(`Agency fee: NGN ${(listing.agency_fee || 0).toLocaleString('en-NG')}`)
  }

  if (listing.landlord_id?.verification_status === 'verified') {
    score += 10
    reasons.push('Verified lister')
  } else if (prefs.verifiedOnly) {
    score -= 8
    cautions.push('Lister is not verified yet')
  }

  if (listing.proof_verified) {
    score += 8
    reasons.push('Room proof verified by admin')
  }

  if (listing.tour_url || listing.tour_photos?.length || listing.has_360_tour) {
    score += prefs.tourWanted ? 12 : 6
    reasons.push('Has a 3D/360 tour')
  } else if (prefs.tourWanted) {
    score -= 8
    cautions.push('No 3D/360 tour yet')
  }

  if (prefs.genderPolicy && (listing.gender_policy === prefs.genderPolicy || listing.gender_policy === 'mixed')) {
    score += 8
    reasons.push(listing.gender_policy === 'mixed' ? 'Mixed gender policy' : 'Matches gender preference')
  } else if (prefs.genderPolicy) {
    score -= 8
    cautions.push('Gender policy may not match')
  }

  if (prefs.maxDistance && listing.distance_minutes <= prefs.maxDistance) {
    score += 8
    reasons.push(`${listing.distance_minutes} min walk to campus`)
  } else if (prefs.maxDistance) {
    score -= 6
    cautions.push(`${listing.distance_minutes} min walk`)
  } else if (listing.distance_minutes <= 10) {
    score += 5
    reasons.push(`${listing.distance_minutes} min walk to campus`)
  }

  const shown = proofCount(listing)
  if (shown >= 4) {
    score += 6
    reasons.push(`${shown}/6 proof items shown`)
  }

  if (!listing.availability_confirmed_at) {
    cautions.push('Availability has not been recently confirmed')
  }

  return {
    score: Math.max(0, Math.min(100, Math.round(score))),
    reasons: reasons.slice(0, 4),
    cautions: cautions.slice(0, 3),
  }
}

export async function recommendListings(req: Request, res: Response) {
  try {
    const prompt = String(req.body?.prompt || '').trim()
    if (!prompt) return res.status(400).json({ message: 'Tell Copilot what kind of room you need.' })

    const prefs = parsePreferences(prompt)
    const visible = await publicListings()
    const filter: any = { ...visible }
    if (prefs.university) filter.nearest_university = prefs.university
    if (prefs.propertyType) filter.property_type = prefs.propertyType
    if (prefs.genderPolicy) filter.gender_policy = { $in: [prefs.genderPolicy, 'mixed'] }
    if (prefs.budget) filter.total_move_in_cost = { $lte: Math.ceil(prefs.budget * 1.25) }

    let listings = await Listing.find(filter)
      .populate('landlord_id', 'full_name verification_status avatar_url')
      .limit(30)

    if (listings.length < 3 && prefs.university) {
      const relaxedSchoolFilter: any = { ...visible, nearest_university: prefs.university }
      if (prefs.genderPolicy) relaxedSchoolFilter.gender_policy = { $in: [prefs.genderPolicy, 'mixed'] }

      listings = await Listing.find(relaxedSchoolFilter)
        .populate('landlord_id', 'full_name verification_status avatar_url')
        .limit(30)
    }

    if (listings.length < 3 && !prefs.university) {
      listings = await Listing.find(visible)
        .populate('landlord_id', 'full_name verification_status avatar_url')
        .limit(30)
    }

    const ranked = listings
      .map((listing) => {
        const plain = listing.toObject()
        const scoring = scoreListing(plain, prefs)
        return { listing: plain, ...scoring }
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)

    const summary = ranked.length
      ? `I found ${ranked.length} option${ranked.length === 1 ? '' : 's'} that best match your request. I ranked them by school fit, total move-in cost, distance, fees, verification, and proof signals.`
      : prefs.university
      ? `I could not find active listings near ${prefs.university} yet. Try checking back after we onboard more listers there, or remove the school filter if you want to see other campuses.`
      : 'I could not find active listings for that request yet. Try widening the school, budget, or room type.'

    res.json({
      summary,
      preferences: prefs,
      recommendations: ranked,
      suggested_questions: [
        'Is the room still available for the listed move-in date?',
        'Are there any extra fees not shown on Spacia?',
        'Can you confirm the nearest campus gate and transport cost?',
        'Can I see the exact room shown in the photos or 360 tour?',
      ],
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Copilot could not process this request.' })
  }
}
