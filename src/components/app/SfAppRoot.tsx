import { subFinalFonts } from '@/components/landing-variants/subfinal/fonts'
import '@/app/designs/sub-final/sub-final.css'
import '@/app/app-theme.css'
import SmoothScroll from '@/components/smooth/SmoothScroll'

// Wraps app pages in the homepage's palette and type. See app-theme.css for how the old zinc/indigo classes are re-pointed.
export default function SfAppRoot({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`sf-root sf-app ${subFinalFonts} min-h-screen bg-paper text-ink antialiased ${className}`}>
      <SmoothScroll />
      {children}
    </div>
  )
}
