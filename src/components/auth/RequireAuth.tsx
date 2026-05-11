'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'

// landlord role also permits agents (both can list properties)
function hasRole(userRole: string, required: string) {
  if (required === 'landlord') return userRole === 'landlord' || userRole === 'agent'
  return userRole === required
}

export default function RequireAuth({ children, role }: { children: React.ReactNode; role?: string }) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return
    if (!user) {
      router.replace('/login')
      return
    }
    if (role && !hasRole(user.role, role)) {
      router.replace('/dashboard')
    }
  }, [user, loading, role, router])

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) return null
  if (role && !hasRole(user.role, role)) return null

  return <>{children}</>
}
