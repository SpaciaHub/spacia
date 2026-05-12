'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LandingSearch({ variant = 'hero' }: { variant?: 'hero' | 'cta' }) {
  const [query, setQuery] = useState('')
  const router = useRouter()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const path = query.trim() ? `/listings?search=${encodeURIComponent(query.trim())}` : '/listings'
    router.push(path)
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center w-full">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Enter a university, area or state…"
        className="flex-1 lg:h-[88px] h-[60px] rounded-l bg-[#FDFEFF] lg:px-6 px-4 lg:text-[20px] text-[16px] font-main text-[#160917] placeholder-[#B3B7BA] outline-none"
      />
      <button
        type="submit"
        className="lg:h-[88px] h-[60px] px-6 lg:px-8 bg-[#498262] hover:bg-[#152E20] transition-colors text-[#FDFEFF] font-bold lg:text-[18px] text-[16px] rounded-r whitespace-nowrap"
      >
        Search
      </button>
    </form>
  )
}
