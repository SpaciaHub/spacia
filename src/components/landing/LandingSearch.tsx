'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LandingSearch() {
  const [query, setQuery] = useState('')
  const router = useRouter()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const path = query.trim() ? `/listings?search=${encodeURIComponent(query.trim())}` : '/listings'
    router.push(path)
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center w-full rounded-2xl border border-zinc-700 bg-zinc-900/95 shadow-2xl shadow-black/30 overflow-hidden">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Enter a university, area or state…"
        className="min-w-0 flex-1 lg:h-[76px] h-[58px] bg-transparent lg:px-6 px-4 lg:text-[18px] text-[15px] font-main text-white placeholder-zinc-500 outline-none"
      />
      <button
        type="submit"
        className="lg:h-[76px] h-[58px] px-5 lg:px-8 bg-indigo-600 hover:bg-indigo-500 transition-colors text-white font-bold lg:text-[17px] text-[15px] whitespace-nowrap"
      >
        Search
      </button>
    </form>
  )
}
