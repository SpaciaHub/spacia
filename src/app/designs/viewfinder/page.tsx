import VfHeader from '@/components/landing-variants/viewfinder/VfHeader'
import VfHero from '@/components/landing-variants/viewfinder/VfHero'
import VfInspect from '@/components/landing-variants/viewfinder/VfInspect'
import { VfCost, VfFooter, VfListers, VfProof, VfSchools } from '@/components/landing-variants/viewfinder/VfSections'
import VfMobileBar from '@/components/landing-variants/viewfinder/VfMobileBar'
import { viewfinderFonts } from '@/components/landing-variants/shared/fonts'

// Direction A: cinematic, media-first. The room fills the screen and you switch how you inspect it.
export default function ViewfinderLanding() {
  return (
    <main className={`vf-root ${viewfinderFonts} min-h-screen bg-paper font-display text-ink antialiased`}>
      <VfHeader />
      <VfHero />
      <VfInspect />
      <VfProof />
      <VfCost />
      <VfSchools />
      <VfListers />
      <VfFooter />
      <VfMobileBar />
    </main>
  )
}
