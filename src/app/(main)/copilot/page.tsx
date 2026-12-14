'use client'

import Link from 'next/link'
import { type FormEvent, useState } from 'react'
import RooflinePage, { RpNotice, RpSection } from '@/components/roofline/RooflinePage'
import { api } from '@/lib/api'

interface CopilotListing {
  _id: string
  title: string
  property_type: string
  nearest_university: string
  nearest_gate?: string
  address: string
  distance_minutes: number
  price_per_year: number
  total_move_in_cost?: number
  agency_fee?: number
  tour_url?: string
  has_360_tour?: boolean
  tour_photos?: string[]
  landlord_id?: { full_name?: string; verification_status?: string }
}

interface Recommendation {
  listing: CopilotListing
  score: number
  reasons: string[]
  cautions: string[]
}

interface CopilotResponse {
  summary: string
  recommendations: Recommendation[]
  suggested_questions: string[]
}

const EXAMPLES = [
  'I need a self-contain near UNILAG under 600k total move-in, no agency fee if possible',
  'Find me a female-friendly mini flat near UI with 3D tour and verified landlord',
  'Closest room to ABU under 250k, direct landlord preferred',
]

const TYPE_LABELS: Record<string, string> = {
  single_room: 'Single room',
  self_contain: 'Self-contain',
  mini_flat: 'Mini flat',
  flat: 'Flat',
  shared_room: 'Shared room',
}

function formatPrice(value?: number) {
  if (!value) return 'Not stated'
  return `₦${value.toLocaleString('en-NG')}`
}

export default function CopilotPage() {
  const [prompt, setPrompt] = useState(EXAMPLES[0])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<CopilotResponse | null>(null)

  async function runCopilot(e?: FormEvent) {
    e?.preventDefault()
    if (!prompt.trim()) return

    setLoading(true)
    setError('')
    try {
      const data = await api.copilot.recommend(prompt) as CopilotResponse
      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Copilot could not search right now.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <RooflinePage
      wide
      eyebrow="Copilot"
      title="Describe the room you need."
      description="Your school, budget, room type and anything you won't compromise on. Copilot ranks live rooms by total cost, distance, fees and how much has been checked."
    >
      <form onSubmit={runCopilot}>
        <label htmlFor="copilot-ask" className="rp-label">Your request</label>
        <div className="rp-ask mt-2">
          <textarea
            id="copilot-ask"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) runCopilot() }}
            rows={2}
            className="rp-textarea"
            placeholder="e.g. self-contain near UNILAG under 600k, no agency fee"
          />
          <button type="submit" className="db-btn" disabled={loading}>
            {loading ? <><span className="rp-spin" aria-hidden="true" />Ranking rooms…</> : 'Find matches'}
          </button>
        </div>
        <div className="rp-chips">
          <span className="rp-label self-center">Try</span>
          {EXAMPLES.map((example) => (
            <button key={example} type="button" onClick={() => setPrompt(example)} className={`rp-chip ${prompt === example ? 'on' : ''}`}>
              {example}
            </button>
          ))}
        </div>
      </form>

      <div className="mt-14">
        <RpNotice tone="bad">{error}</RpNotice>
        {!result ? (
          <div className="rp-empty" style={{ borderTop: '1px solid var(--sp-line)' }}>
            <p className="rp-empty-t">Your matches will show here.</p>
            <p className="rp-empty-s">Each one comes with why it fits, what to check before you travel, and the total you would pay to move in.</p>
          </div>
        ) : (
          <div className="rp-split">
            <div>
              <p className="rp-summary">{result.summary}</p>
              <RpSection label="Best matches" count={result.recommendations.length} className="mt-10">
                {result.recommendations.length === 0 && <p className="db-empty">No live rooms match yet. Try a higher budget or a nearby area.</p>}
                {result.recommendations.map(({ listing, score, reasons, cautions }, i) => (
                  <article key={listing._id} className="rp-rec">
                    <span className="rp-rec-n">{String(i + 1).padStart(2, '0')}</span>
                    <div className="min-w-0">
                      <div className="rp-rec-meta" style={{ marginTop: 0, marginBottom: 8 }}>
                        <span className="db-tag sig">{score}% match</span>
                        <span className="db-tag">{TYPE_LABELS[listing.property_type] ?? listing.property_type}</span>
                        {listing.landlord_id?.verification_status === 'verified' && <span className="db-tag ok">Verified lister</span>}
                        {(listing.has_360_tour || listing.tour_photos?.length) ? <span className="db-tag">360° tour</span> : null}
                      </div>
                      <Link href={`/listings/${listing._id}`} className="rp-rec-t hover:underline decoration-[var(--mo-signal)] underline-offset-4">{listing.title}</Link>
                      <p className="rp-item-s">
                        {listing.nearest_university} · {listing.nearest_gate ?? listing.address} · {listing.distance_minutes} min walk
                      </p>
                      <div className="rp-rec-cols">
                        <div>
                          <p className="rp-label">Why it fits</p>
                          <ul>
                            {reasons.length ? reasons.map((reason) => <li key={reason}>{reason}</li>) : <li className="none">No strong match signals yet.</li>}
                          </ul>
                        </div>
                        <div className="warn">
                          <p className="rp-label">Check before viewing</p>
                          <ul>
                            {cautions.length ? cautions.map((caution) => <li key={caution}>{caution}</li>) : <li className="none">Nothing flagged in the listing.</li>}
                          </ul>
                        </div>
                      </div>
                      <Link href={`/listings/${listing._id}`} className="rp-go">See the room</Link>
                    </div>
                    <div className="rp-rec-price">
                      <span className="rp-amount">{formatPrice(listing.total_move_in_cost ?? listing.price_per_year)}</span>
                      <small className="tot">total to move in</small>
                      <small>{formatPrice(listing.price_per_year)} / year rent</small>
                    </div>
                  </article>
                ))}
              </RpSection>
            </div>
            {result.suggested_questions.length > 0 && (
              <aside>
                <RpSection label="Ask the lister">
                  <ol className="rp-qs">
                    {result.suggested_questions.map((q) => <li key={q}>{q}</li>)}
                  </ol>
                </RpSection>
              </aside>
            )}
          </div>
        )}
      </div>
    </RooflinePage>
  )
}
