'use client'

import { use, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Bus, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react'
import { api } from '@/lib/api'
import ListingCard, { ListingData } from '@/components/listings/ListingCard'
import { SCHOOLS, SchoolSlug } from '@/lib/schools'

export default function SchoolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params)
  const school = SCHOOLS[slug as SchoolSlug]
  const [listings, setListings] = useState<ListingData[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!school) return
    api.listings.getAll({ university: school.code, limit: '6' })
      .then((data) => setListings((data as { listings: ListingData[] }).listings))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [school])

  if (!school) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-center">
        <div>
          <p className="font-semibold text-white">School guide not found</p>
          <Link href="/schools" className="mt-3 inline-flex text-sm text-indigo-300 hover:text-indigo-200">
            Browse schools
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <section className="border-b border-zinc-800 bg-zinc-900">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <Link href="/schools" className="mb-6 inline-flex text-sm text-zinc-400 hover:text-white">
            Back to schools
          </Link>
          <div className="grid gap-8 lg:grid-cols-[1fr_340px] lg:items-end">
            <div>
              <p className="mb-3 text-sm font-medium text-indigo-300">Student housing guide</p>
              <h1 className="text-3xl font-bold text-white sm:text-4xl">{school.name} accommodation</h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-zinc-400">
                Find rooms near {school.code} with real move-in costs, nearest gate details, transport notes,
                room proof, and direct-owner options before you book an inspection.
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
              <p className="text-xs uppercase tracking-wide text-zinc-500">Typical rent range</p>
              <p className="mt-1 text-2xl font-bold text-white">{school.averageRent}</p>
              <p className="mt-3 text-sm text-zinc-400">{school.city}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-8 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <MapPin className="mb-3 h-5 w-5 text-indigo-300" />
            <h2 className="font-semibold text-white">Popular student areas</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-400">{school.areas.join(', ')}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <Bus className="mb-3 h-5 w-5 text-emerald-300" />
            <h2 className="font-semibold text-white">Campus gates</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-400">{school.gates.join(', ')}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5">
            <ShieldCheck className="mb-3 h-5 w-5 text-amber-300" />
            <h2 className="font-semibold text-white">What Spacia checks</h2>
            <p className="mt-2 text-sm leading-6 text-zinc-400">Fees, proof photos, lister type, route notes, and availability freshness.</p>
          </div>
        </div>

        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Available near {school.code}</h2>
            <p className="mt-1 text-sm text-zinc-500">Browse before login. Contact and viewing requests require an account.</p>
          </div>
          <Link href={`/listings?university=${school.code}`} className="inline-flex items-center gap-2 text-sm font-medium text-indigo-300 hover:text-indigo-200">
            See all {school.code} listings <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-72 animate-pulse rounded-2xl bg-zinc-900" />)}
          </div>
        ) : listings.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((listing) => <ListingCard key={listing._id} listing={listing} />)}
          </div>
        ) : (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center">
            <CheckCircle2 className="mx-auto mb-3 h-8 w-8 text-zinc-600" />
            <p className="font-medium text-white">No live {school.code} listings yet</p>
            <p className="mt-1 text-sm text-zinc-500">We are onboarding landlords around this campus.</p>
          </div>
        )}
      </div>
    </div>
  )
}
