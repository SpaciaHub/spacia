'use client'

import { useRouter } from 'next/navigation'

// Same behaviour as LandingSearch: /listings?search=<query>, or /listings when empty.
export function useSearchSubmit() {
  const router = useRouter()
  return (query: string) => {
    const q = query.trim()
    router.push(q ? `/listings?search=${encodeURIComponent(q)}` : '/listings')
  }
}
