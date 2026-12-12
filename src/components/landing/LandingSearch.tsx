'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight } from 'lucide-react'

export default function LandingSearch() {
  const [query, setQuery] = useState('')
  const router = useRouter()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const path = query.trim() ? `/listings?search=${encodeURIComponent(query.trim())}` : '/listings'
    router.push(path)
  }

  return (
    <form onSubmit={handleSubmit} role="search" className="group flex w-full items-end gap-3 border-b-2 border-ink pb-2 focus-within:border-campus">
      <label className="min-w-0 flex-1">
        <span className="mb-1 block font-label text-[10px] uppercase tracking-[0.1em] text-ink-muted">School, area or gate</span>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="UNILAG, Akoka, Yaba…"
          className="w-full bg-transparent font-display text-xl min-w-0 text-ink placeholder:text-ink-muted/60 outline-none sm:text-2xl lg:text-xl xl:text-2xl"
        />
      </label>
      <button
        type="submit"
        className="inline-flex shrink-0 items-center gap-2 rounded-full bg-campus-fill px-5 py-2.5 text-sm font-medium text-on-campus transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-campus"
      >
        Search
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </form>
  )
}
