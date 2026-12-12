import MoHeader from '@/components/landing-variants/moment/MoHeader'
import { MoHero, MoMoment, MoTicker } from '@/components/landing-variants/moment/MoHero'
import MoInspect from '@/components/landing-variants/moment/MoInspect'
import MoLoader from '@/components/landing-variants/moment/MoLoader'
import { MoClose, MoDefinition, MoFooter, MoProof, MoQuestions, MoSchools } from '@/components/landing-variants/moment/MoSections'
import { momentFonts } from '@/components/landing-variants/moment/fonts'
import './moment.css'

// Direction D: built from three references (a Swiss-watch site, a loud studio site, a 3D "tornado" gallery).
// A spiral of real rooms is the hero; bracketed labels, one orange signal colour, italic serif accents.
export default function MomentLanding() {
  return (
    <main className={`mo-root ${momentFonts} min-h-screen bg-paper font-display text-ink antialiased`}>
      <MoLoader />
      <MoHeader />
      <MoHero />
      <MoTicker />
      <MoMoment />
      <MoInspect />
      <MoProof />
      <MoDefinition />
      <MoSchools />
      <MoQuestions />
      <MoClose />
      <MoFooter />
    </main>
  )
}
