'use client'

import RequireAuth from '@/components/auth/RequireAuth'
import MapRoom from '@/components/dashboard/map-room/MapRoom'

// Dashboard home: Map room, a street map of everything you're weighing up, with the list beside it.
export default function DashboardPage() {
  return (
    <RequireAuth>
      <MapRoom />
    </RequireAuth>
  )
}
