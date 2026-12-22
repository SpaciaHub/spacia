'use client'

import { SWRConfig } from 'swr'
import { useAuth } from '@/context/AuthContext'
import { retryRead } from '@/lib/api'

// Share data only within the current account's main layout, never across sign-outs.
const config = {
  provider: () => new Map(),
  shouldRetryOnError: retryRead,
  errorRetryCount: 4,
  errorRetryInterval: 2000,
}

export default function TabDataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  return <SWRConfig key={user?.id ?? 'guest'} value={config}>{children}</SWRConfig>
}
