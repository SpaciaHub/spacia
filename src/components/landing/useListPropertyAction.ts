'use client'

import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'

// Signed in: go straight to the new-listing form. Signed out: choose a lister role.
export function useListPropertyAction(onNavigate?: () => void) {
  const router = useRouter()
  const { user } = useAuth()
  const href = user ? '/dashboard/listings/new' : '/signup?role=lister'

  function handleClick(e: React.MouseEvent<HTMLAnchorElement>) {
    const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('token'))
    if (!user && !hasToken) {
      onNavigate?.()
      return
    }

    e.preventDefault()
    onNavigate?.()
    router.push('/dashboard/listings/new')
  }

  return { href, handleClick }
}
