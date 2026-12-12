import WfHeader from '@/components/landing-variants/wayfinder/WfHeader'
import WfHero from '@/components/landing-variants/wayfinder/WfHero'
import { WfBoard, WfFare, WfFooter, WfLines, WfListers, WfProof, WfSteps } from '@/components/landing-variants/wayfinder/WfSections'
import { wayfinderFonts } from '@/components/landing-variants/shared/fonts'

// Direction B: transit wayfinding. Maps, walking rings, a departure board and school "lines".
export default function WayfinderLanding() {
  return (
    <main className={`wf-root ${wayfinderFonts} min-h-screen bg-paper font-display text-ink antialiased`}>
      <WfHeader />
      <WfHero />
      <WfBoard />
      <WfProof />
      <WfFare />
      <WfLines />
      <WfSteps />
      <WfListers />
      <WfFooter />
    </main>
  )
}
