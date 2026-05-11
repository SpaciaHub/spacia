'use client'

import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'

export default function LandingNav() {
  const { user, loading } = useAuth()

  if (loading) return <div className="w-32 h-8" />

  if (user) {
    return (
      <div className="flex items-center gap-4">
        <Link href="/listings" className="text-zinc-400 hover:text-white text-sm transition-colors">Browse</Link>
        <Link href="/dashboard" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-500 transition-colors">
          Dashboard
        </Link>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-4">
      <Link href="/listings" className="text-zinc-400 hover:text-white text-sm transition-colors">Browse</Link>
      <Link href="/login" className="text-zinc-400 hover:text-white text-sm transition-colors">Log in</Link>
      <Link href="/signup" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-500 transition-colors">
        Get started
      </Link>
    </div>
  )
}
