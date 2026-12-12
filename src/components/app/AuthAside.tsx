import Image from 'next/image'
import SpaciaLogo from '@/components/brand/SpaciaLogo'
import RevealLines, { Em } from '@/components/landing/RevealLines'
import { PHOTOS } from '@/components/landing/content'

// Left half of the sign-in pages on large screens: a real room, the homepage line and what Spacia shows on every listing.
export default function AuthAside() {
  return (
    <aside className="relative hidden h-screen overflow-hidden lg:sticky lg:top-0 lg:block">
      <div className="photo-grain absolute inset-0">
        <Image src={PHOTOS.bedroom} alt="" fill priority sizes="50vw" className="object-cover" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0a] via-[#0b0b0a]/40 to-[#0b0b0a]/30" aria-hidden="true" />
      <div className="relative flex h-full flex-col justify-between p-10 text-[#f1efe8] xl:p-14">
        <div className="[&_*]:!text-[#f1efe8]">
          <SpaciaLogo size="sm" tone="editorial" />
        </div>
        <div>
          <p className="font-label text-[11px] uppercase tracking-[0.14em] text-[#bdb9af]">
            <span className="text-[#ff5a2c]">[●]</span> Student housing in Nigeria
          </p>
          <RevealLines
            immediate
            as="h2"
            className="mt-4 font-display text-[clamp(3rem,5vw,5.5rem)] font-semibold leading-[0.9] tracking-[-0.055em]"
            lines={[
              'Find your space',
              <span key="em"><Em><span className="text-[#ff5a2c]">before</span></Em> you arrive.</span>,
            ]}
          />
          <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 font-label text-[11px] uppercase tracking-[0.12em] text-[#d6d2c7]">
            <li>Exact rent &amp; fees</li>
            <li>Walk to your gate</li>
            <li>Verified listers</li>
            <li>360° rooms</li>
          </ul>
        </div>
      </div>
    </aside>
  )
}
