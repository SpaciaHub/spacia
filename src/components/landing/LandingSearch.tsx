'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'

export default function LandingSearch() {
  const [query, setQuery] = useState('')
  const router = useRouter()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const path = query.trim() ? `/listings?search=${encodeURIComponent(query.trim())}` : '/listings'
    router.push(path)
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-3 max-w-xl mx-auto bg-zinc-900 border border-zinc-700 rounded-xl p-2">
      <Search className="w-5 h-5 text-zinc-500 ml-2 shrink-0" />
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by university or area..."
        className="flex-1 bg-transparent outline-none text-white placeholder-zinc-500 text-sm"
      />
      <button type="submit" className="bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm hover:bg-indigo-500 transition-colors shrink-0">
        Search
      </button>
    </form>
  )
}
