'use client'

import RequireAuth from '@/components/auth/RequireAuth'
import SplitView from '@/components/dashboard/try/SplitView'

// Trial layout for choosing a new dashboard. The roofline dashboard at /dashboard is unchanged.
export default function DashboardSplitPage() {
  return (
    <RequireAuth>
      <SplitView />
    </RequireAuth>
  )
}
