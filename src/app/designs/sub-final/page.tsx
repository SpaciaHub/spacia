import SfHeader from '@/components/landing-variants/subfinal/SfHeader'
import SfHero from '@/components/landing-variants/subfinal/SfHero'
import SfLookInside from '@/components/landing-variants/subfinal/SfLookInside'
import dynamic from 'next/dynamic'
import { MoFooter } from '@/components/landing-variants/moment/MoSections'
import { subFinalFonts } from '@/components/landing-variants/subfinal/fonts'
import './sub-final.css'

// Sections below the fold load as separate chunks. They still render on the server, so nothing jumps.
const SfWalk = dynamic(() => import('@/components/landing-variants/subfinal/SfWalk'))
const SfReceipt = dynamic(() => import('@/components/landing-variants/subfinal/SfReceipt'))
const SfSchools = dynamic(() => import('@/components/landing-variants/subfinal/SfSchools'))

// Sub-final: the parts AJ kept from each direction, in Moment's palette.
// Moment's room spiral, Open House's phone-between-two-rooms row, Viewfinder's walk to campus, and the main page's move-in receipt.
export default function SubFinalLanding() {
  return (
    <main className={`sf-root ${subFinalFonts} min-h-screen bg-paper font-display text-ink antialiased`}>
      <SfHeader />
      <SfHero />
      <SfLookInside />
      <SfWalk />
      <SfReceipt />
      <SfSchools />
      <MoFooter />
    </main>
  )
}
