'use client'

import { useRouter } from 'next/navigation'

import { findSchool, useDirectory } from '@/lib/directory'
export function useSearchSubmit() {
  const router = useRouter()
  const { schools } = useDirectory()
  return (query: string) => {
    const q = query.trim()
    const match = findSchool(schools, q)
    if (match) return router.push('/listings?university=' + encodeURIComponent(match.code))
    router.push(q ? `/listings?search=${encodeURIComponent(q)}` : '/listings')
  }
}
