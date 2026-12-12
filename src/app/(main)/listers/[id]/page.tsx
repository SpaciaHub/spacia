'use client'

import { use, useEffect, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, BadgeCheck, BriefcaseBusiness, CalendarDays, CheckCircle2, ChevronLeft, Circle, Home, Shield, Star } from 'lucide-react'
import { api } from '@/lib/api'
import type { ListingData } from '@/components/listings/ListingCard'
import SfListingCard from '@/components/listings/sf/SfListingCard'

interface TrustSummary {
  rating: number | null
  total_reviews: number
  hidden_fee_reports: number
  unresolved_reports: number
  resolved_reports: number
  active_listings: number
  confirmed_viewings: number
  verification_status: string
  trust_score: number
}

interface ListerProfile {
  _id: string
  full_name: string
  business_name?: string
  avatar_url?: string
  role: 'landlord' | 'agent'
  verification_status: string
  universities?: string[]
  createdAt?: string
  trust_summary?: TrustSummary
  verification_levels?: Array<{ key: string; label: string; passed: boolean }>
}

interface ListerResponse {
  lister: ListerProfile
  listings: ListingData[]
}

function formatJoined(value?: string) {
  if (!value) return 'New on Spacia'
  return `On Spacia since ${new Date(value).toLocaleDateString('en-NG', { month: 'short', year: 'numeric' })}`
}

export default function ListerProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [profile, setProfile] = useState<ListerResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.listers.getOne(id)
      .then((data) => setProfile(data as ListerResponse))
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load lister profile'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 px-4 py-8">
        <div className="mx-auto max-w-6xl">
          <div className="h-56 animate-pulse rounded-3xl bg-zinc-900" />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => <div key={item} className="h-72 animate-pulse rounded-2xl bg-zinc-900" />)}
          </div>
        </div>
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-zinc-950 px-4 text-center">
        <p className="text-zinc-400">{error || 'Lister not found'}</p>
        <Link href="/listings" className="text-sm font-medium text-indigo-400 hover:text-indigo-300">Browse listings</Link>
      </div>
    )
  }

  const { lister, listings } = profile
  const trust = lister.trust_summary
  const verified = lister.verification_status === 'verified'

  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <Link href="/listings" className="mb-6 flex w-fit items-center gap-1 text-sm text-zinc-400 transition-colors hover:text-white">
          <ChevronLeft className="h-4 w-4" />
          Back to listings
        </Link>

        <section className="rounded-3xl border border-zinc-800 bg-zinc-900 p-5 sm:p-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex min-w-0 gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-2xl font-bold text-white">
                {(lister.business_name || lister.full_name)?.[0]?.toUpperCase() ?? 'S'}
              </div>
              <div className="min-w-0">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                    verified
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                  }`}>
                    {verified ? <Shield className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                    {verified ? 'Verified lister' : 'Verification pending'}
                  </span>
                  <span className="rounded-full border border-zinc-700 px-2.5 py-1 text-xs font-medium capitalize text-zinc-400">
                    {lister.role}
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-white sm:text-3xl">{lister.business_name || lister.full_name}</h1>
                {lister.business_name && <p className="mt-1 text-sm text-zinc-400">{lister.full_name}</p>}
                <p className="mt-2 text-sm text-zinc-500">{formatJoined(lister.createdAt)}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/5 px-5 py-4">
              <p className="text-sm font-medium text-indigo-300">Lister trust score</p>
              <p className="mt-1 text-4xl font-bold text-white">{trust?.trust_score ?? 20}%</p>
              <p className="mt-1 text-xs text-zinc-500">Based on verification, ratings, reports, active supply, and confirmed viewings.</p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
              <Star className="mb-3 h-5 w-5 text-amber-400" />
              <p className="text-xs text-zinc-500">Rating</p>
              <p className="mt-1 font-semibold text-white">{trust?.rating ? `${trust.rating}/5` : 'No ratings yet'}</p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
              <CalendarDays className="mb-3 h-5 w-5 text-indigo-300" />
              <p className="text-xs text-zinc-500">Confirmed viewings</p>
              <p className="mt-1 font-semibold text-white">{trust?.confirmed_viewings ?? 0}</p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
              <Home className="mb-3 h-5 w-5 text-emerald-300" />
              <p className="text-xs text-zinc-500">Active listings</p>
              <p className="mt-1 font-semibold text-white">{trust?.active_listings ?? listings.length}</p>
            </div>
            <div className={`rounded-2xl border p-4 ${(trust?.unresolved_reports ?? 0) === 0 ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-red-500/20 bg-red-500/5'}`}>
              <AlertTriangle className={`mb-3 h-5 w-5 ${(trust?.unresolved_reports ?? 0) === 0 ? 'text-emerald-300' : 'text-red-300'}`} />
              <p className="text-xs text-zinc-500">Open reports</p>
              <p className={`mt-1 font-semibold ${(trust?.unresolved_reports ?? 0) === 0 ? 'text-emerald-300' : 'text-red-300'}`}>{trust?.unresolved_reports ?? 0}</p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4">
              <BadgeCheck className="mb-3 h-5 w-5 text-blue-300" />
              <p className="text-xs text-zinc-500">Resolved reports</p>
              <p className="mt-1 font-semibold text-white">{trust?.resolved_reports ?? 0}</p>
            </div>
          </div>

          {lister.universities?.length ? (
            <div className="mt-5 flex flex-wrap items-center gap-2 text-sm text-zinc-400">
              <BriefcaseBusiness className="h-4 w-4 text-zinc-500" />
              Lists near {lister.universities.join(', ')}
            </div>
          ) : null}
        </section>

        <section className="mt-6 rounded-3xl border border-zinc-800 bg-zinc-900 p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-white">Verification levels</h2>
            <p className="mt-1 text-sm text-zinc-500">A clearer view of what Spacia has checked for this lister.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {(lister.verification_levels ?? []).map((level) => {
              const Icon = level.passed ? CheckCircle2 : Circle
              return (
                <div
                  key={level.key}
                  className={`rounded-2xl border p-4 ${
                    level.passed
                      ? 'border-emerald-500/20 bg-emerald-500/5'
                      : 'border-zinc-800 bg-zinc-950'
                  }`}
                >
                  <Icon className={`mb-3 h-5 w-5 ${level.passed ? 'text-emerald-300' : 'text-zinc-600'}`} />
                  <p className={`text-sm font-medium ${level.passed ? 'text-emerald-100' : 'text-zinc-400'}`}>{level.label}</p>
                </div>
              )
            })}
          </div>
        </section>

        <section className="mt-8">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">Active listings</h2>
              <p className="mt-1 text-sm text-zinc-500">{listings.length} currently available</p>
            </div>
          </div>

          {listings.length === 0 ? (
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-16 text-center">
              <p className="text-sm text-zinc-400">This lister has no active listings right now.</p>
            </div>
          ) : (
            <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {listings.map((listing, i) => <SfListingCard key={listing._id} listing={listing} index={i} />)}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
