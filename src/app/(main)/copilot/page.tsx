'use client'

import Link from 'next/link'
import { type FormEvent, useState } from 'react'
import { Bot, ArrowRight, AlertTriangle, BadgeCheck, Loader2, Search, Sparkles } from 'lucide-react'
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
  return `NGN ${value.toLocaleString('en-NG')}`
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
    <div className="min-h-screen bg-zinc-950">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-8 grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-end">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-sm text-indigo-300">
              <Bot className="h-4 w-4" />
              Spacia Housing Copilot
            </div>
            <h1 className="text-3xl font-bold text-white sm:text-4xl">Tell Spacia what kind of room you need.</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-400 sm:text-base">
              Copilot ranks listings by school fit, total move-in cost, distance, hidden-fee risk, lister trust, proof, and 3D tour availability.
            </p>
          </div>

          <form onSubmit={runCopilot} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 shadow-2xl shadow-black/20">
            <label className="mb-2 block text-sm font-medium text-zinc-300">Your housing request</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={4}
              className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-sm leading-6 text-white outline-none transition-shadow placeholder:text-zinc-600 focus:ring-2 focus:ring-indigo-500"
              placeholder="e.g. self-contain near UNILAG under 600k, no agency fee"
            />
            <button
              type="submit"
              disabled={loading}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {loading ? 'Ranking listings...' : 'Find best matches'}
            </button>
          </form>
        </div>

        <div className="mb-8 flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => setPrompt(example)}
              className="rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-400 transition-colors hover:border-indigo-500/50 hover:text-indigo-300"
            >
              {example}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {!result ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/60 px-6 py-16 text-center">
            <Search className="mx-auto mb-4 h-8 w-8 text-zinc-600" />
            <p className="font-medium text-white">Ask Copilot to compare the live listings.</p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-500">
              Include your school, budget, room type, distance, fee preference, and whether you want a verified lister or 3D tour.
            </p>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <div>
              <p className="mb-4 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm leading-6 text-zinc-300">
                {result.summary}
              </p>

              <div className="space-y-4">
                {result.recommendations.map(({ listing, score, reasons, cautions }) => (
                  <div key={listing._id} className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-indigo-500/10 px-2.5 py-1 text-xs font-medium text-indigo-300">{score}% match</span>
                          <span className="text-xs text-zinc-500">{TYPE_LABELS[listing.property_type] ?? listing.property_type}</span>
                          {listing.landlord_id?.verification_status === 'verified' && (
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
                              <BadgeCheck className="h-3 w-3" />
                              Verified
                            </span>
                          )}
                        </div>
                        <h2 className="text-lg font-semibold text-white">{listing.title}</h2>
                        <p className="mt-1 text-sm text-zinc-500">
                          {listing.nearest_university} / {listing.nearest_gate ?? listing.address} / {listing.distance_minutes} min walk
                        </p>
                      </div>

                      <div className="shrink-0 text-left sm:text-right">
                        <p className="text-sm font-semibold text-white">{formatPrice(listing.price_per_year)}/yr</p>
                        <p className="text-xs text-emerald-300">{formatPrice(listing.total_move_in_cost ?? listing.price_per_year)} total move-in</p>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <div>
                        <p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-zinc-500">Why it fits</p>
                        <div className="space-y-2">
                          {reasons.length ? reasons.map((reason) => (
                            <p key={reason} className="flex items-start gap-2 text-sm text-zinc-300">
                              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                              {reason}
                            </p>
                          )) : <p className="text-sm text-zinc-500">No strong match signals yet.</p>}
                        </div>
                      </div>

                      <div>
                        <p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-zinc-500">Check before viewing</p>
                        <div className="space-y-2">
                          {cautions.length ? cautions.map((caution) => (
                            <p key={caution} className="flex items-start gap-2 text-sm text-zinc-400">
                              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                              {caution}
                            </p>
                          )) : <p className="text-sm text-zinc-500">No major cautions from the listing data.</p>}
                        </div>
                      </div>
                    </div>

                    <Link
                      href={`/listings/${listing._id}`}
                      className="mt-4 inline-flex items-center gap-2 rounded-xl bg-zinc-800 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700"
                    >
                      View listing
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                ))}
              </div>
            </div>

            <aside className="h-fit rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
              <h3 className="font-semibold text-white">Questions to ask</h3>
              <div className="mt-4 space-y-3">
                {result.suggested_questions.map((question) => (
                  <p key={question} className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm leading-6 text-zinc-400">
                    {question}
                  </p>
                ))}
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  )
}
