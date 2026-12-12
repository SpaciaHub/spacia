import OhHeader from '@/components/landing-variants/openhouse/OhHeader'
import OhHero from '@/components/landing-variants/openhouse/OhHero'
import OhLookAround from '@/components/landing-variants/openhouse/OhLookAround'
import { OhCost, OhFooter, OhListers, OhSchools, OhSteps, OhTrust } from '@/components/landing-variants/openhouse/OhSections'
import { openHouseFonts } from '@/components/landing-variants/shared/fonts'

// Direction C: warm and friendly. The product itself (a listing on a phone) is the hero.
export default function OpenHouseLanding() {
  return (
    <main className={`oh-root ${openHouseFonts} min-h-screen bg-paper font-display text-ink antialiased`}>
      <OhHeader />
      <OhHero />
      <OhLookAround />
      <OhCost />
      <OhTrust />
      <OhSchools />
      <OhSteps />
      <OhListers />
      <OhFooter />
    </main>
  )
}
