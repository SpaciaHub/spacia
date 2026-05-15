import Link from 'next/link'
import { MapPin, ArrowRight } from 'lucide-react'
import { SCHOOLS } from '@/lib/schools'

export default function SchoolsPage() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white">Student housing by school</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
            Browse rooms with campus route details, total move-in cost, proof photos, and no-agency-fee options.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(SCHOOLS).map(([slug, school]) => (
            <Link
              key={slug}
              href={`/schools/${slug}`}
              className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 transition-colors hover:border-indigo-500/60"
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600/15 text-indigo-300">
                <MapPin className="h-5 w-5" />
              </div>
              <h2 className="font-semibold text-white">{school.name}</h2>
              <p className="mt-1 text-sm text-zinc-500">{school.city}</p>
              <p className="mt-3 text-xs text-zinc-400">{school.areas.slice(0, 3).join(', ')}</p>
              <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-indigo-300">
                View area guide <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
