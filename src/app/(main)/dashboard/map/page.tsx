'use client'

import RequireAuth from '@/components/auth/RequireAuth'
import MapRoom from '@/components/dashboard/try/MapRoom'

// Trial layout for choosing a new dashboard. The roofline dashboard at /dashboard is unchanged.
export default function DashboardMapPage() {
  return (
    <RequireAuth>
      <MapRoom />
    </RequireAuth>
  )
}
