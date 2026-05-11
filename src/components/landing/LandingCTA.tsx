'use client'

import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'

export default function LandingCTA() {
  const { user, loading } = useAuth()

  if (loading) return <div className="w-40 h-11 bg-zinc-800 rounded-xl animate-pulse mx-auto" />

  const href = user ? '/dashboard/listings/new' : '/signup?role=landlord'

  return (
    <Link href={href} className="bg-indigo-600 text-white px-8 py-3 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors">
      List your property
    </Link>
  )
}
