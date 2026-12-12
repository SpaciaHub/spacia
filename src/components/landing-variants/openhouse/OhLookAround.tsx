'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Box, Camera, LayoutPanelTop, Move } from 'lucide-react'
import FloorPlan from '@/components/landing/FloorPlan'
import { PHOTOS } from '@/components/landing/content'
import DragPan from '../shared/DragPan'
import TourLauncher from '../shared/TourLauncher'

const TABS = [
  { id: 'look', label: 'Look around', icon: Move },
  { id: 'photos', label: 'Photos', icon: Camera },
  { id: 'plan', label: 'Floor plan', icon: LayoutPanelTop },
] as const

export default function OhLookAround() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('look')
  return (
    <section aria-labelledby="oh-look" className="mx-auto max-w-[1320px] px-5 py-24 lg:px-8 lg:py-32">
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
        <h2 id="oh-look" className="max-w-2xl font-editorial text-4xl font-semibold leading-[1.02] tracking-[-0.03em] sm:text-6xl">Look around before you leave home.</h2>
        <div role="tablist" aria-label="Ways to see the room" className="flex gap-1 rounded-full bg-paper-2 p-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors sm:px-4 ${tab === id ? 'bg-[var(--oh-card)] text-ink shadow-sm' : 'text-ink-muted hover:text-ink'}`}>
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span className={tab === id ? '' : 'hidden sm:inline'}>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="relative mt-10 aspect-[4/5] overflow-hidden rounded-[32px] bg-paper-2 sm:aspect-[16/9]">
        {tab === 'look' && (
          <>
            <DragPan src={PHOTOS.livingRoom} alt="Drag to look around a sample room" className="absolute inset-0" />
            <span className="pointer-events-none absolute left-1/2 top-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-[#000]/55 px-4 py-2 text-sm font-semibold text-[#fff]">
              <Move className="h-4 w-4" aria-hidden="true" /> Drag to look around
            </span>
          </>
        )}
        {tab === 'photos' && (
          <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 gap-2 p-2 sm:grid-cols-4">
            <div className="relative col-span-2 row-span-2 overflow-hidden rounded-[24px]"><Image src={PHOTOS.bedroom} alt="Sample bedroom" fill sizes="50vw" className="object-cover" /></div>
            {[PHOTOS.twinRoom, PHOTOS.sharedRoom, PHOTOS.livingRoom, PHOTOS.compound].map((p) => (
              <div key={p} className="relative hidden overflow-hidden rounded-[24px] sm:block"><Image src={p} alt="" fill sizes="25vw" className="object-cover" /></div>
            ))}
          </div>
        )}
        {tab === 'plan' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#f2eadf] text-[#1f1b16]">
            <FloorPlan className="w-[88%] max-w-4xl" />
          </div>
        )}
        <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-full bg-[var(--oh-card)] px-4 py-2 text-sm font-semibold text-ink">Sample · Mini flat, Onike</span>
          <TourLauncher className="inline-flex items-center gap-2 rounded-full bg-campus-fill px-5 py-2.5 text-sm font-semibold text-on-campus hover:opacity-90">
            <Box className="h-4 w-4" aria-hidden="true" /> Open the 360° tour
          </TourLauncher>
        </div>
      </div>
    </section>
  )
}
