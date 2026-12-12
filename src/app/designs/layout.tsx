import type { Metadata } from 'next'
import './designs.css'

// Alternate landing page directions for comparison. Kept out of search results.
export const metadata: Metadata = {
  title: 'Spacia landing designs',
  robots: { index: false, follow: false },
}

export default function DesignsLayout({ children }: { children: React.ReactNode }) {
  return children
}
