import LandingHeader from '@/components/landing/LandingHeader'
import HeroPlanReveal from '@/components/landing/HeroPlanReveal'
import ProofCallouts from '@/components/landing/ProofCallouts'
import CostReceipt from '@/components/landing/CostReceipt'
import RoomStrip from '@/components/landing/RoomStrip'
import SchoolIndex from '@/components/landing/SchoolIndex'
import HowItWorks from '@/components/landing/HowItWorks'
import ListerSection from '@/components/landing/ListerSection'
import LandingFooter from '@/components/landing/LandingFooter'
import StickyCta from '@/components/landing/StickyCta'
import { landingFontVariables } from '@/components/landing/fonts'

export default function OriginalLanding() {
  return (
    <main id="top" className={`${landingFontVariables} paper-grain min-h-screen bg-paper font-display text-ink antialiased`}>
      <LandingHeader />
      <HeroPlanReveal />
      <ProofCallouts />
      <CostReceipt />
      <RoomStrip />
      <SchoolIndex />
      <HowItWorks />
      <ListerSection />
      <LandingFooter />
      <StickyCta />
    </main>
  )
}

