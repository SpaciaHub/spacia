'use client'

import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'

// Header auth links. Nothing renders while auth is loading.
export default function NavAuth({ loginClass, primaryClass }: { loginClass: string; primaryClass: string }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (user) {
    return (
      <Link href="/dashboard" className={primaryClass}>
        Dashboard
      </Link>
    )
  }
  return (
    <>
      <Link href="/login" className={loginClass}>
        Log in
      </Link>
      <Link href="/signup" className={primaryClass}>
        Get started
      </Link>
    </>
  )
}
