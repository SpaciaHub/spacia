'use client'

import { SWRConfig } from 'swr'
import { useAuth } from '@/context/AuthContext'

// Share data only within the current account's main layout, never across sign-outs.
const config = { provider: () => new Map(), shouldRetryOnError: false }

export default function TabDataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  return <SWRConfig key={user?.id ?? 'guest'} value={config}>{children}</SWRConfig>
}
