import dynamic from 'next/dynamic'
import SfHeader from './SfHeader'
import SfHero from './SfHero'
import SfLookInside from './SfLookInside'
import SfAtmosphere from './SfAtmosphere'
import SfFooter from './SfFooter'
import { subFinalFonts } from './fonts'
import SmoothScroll from '@/components/smooth/SmoothScroll'
import '@/app/designs/sub-final/sub-final.css'

// Sections below the fold load as separate chunks. They still render on the server, so nothing jumps.
const SfWalk = dynamic(() => import('./SfWalk'))
const SfReceipt = dynamic(() => import('./SfReceipt'))
const SfSchools = dynamic(() => import('./SfSchools'))
const SfPromises = dynamic(() => import('./SfPromises'))

// The homepage: Moment's room spiral,
// Open House's phone between two rooms, Viewfinder's walk to campus, the move-in receipt and the school list.
export default function SubFinalLanding() {
  return (
    <main id="top" className={`sf-root ${subFinalFonts} min-h-screen bg-paper font-display text-ink antialiased`}>
      <SmoothScroll />
      <SfAtmosphere />
      <SfHeader />
      <SfHero />
      <SfLookInside />
      <SfWalk />
      <SfReceipt />
      <SfSchools tag="[05]" />
      <SfPromises />
      <SfFooter />
    </main>
  )
}
