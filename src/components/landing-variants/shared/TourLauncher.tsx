'use client'

import dynamic from 'next/dynamic'
import { useState, type ReactNode } from 'react'

const PanoViewer = dynamic(() => import('@/components/listings/PanoViewer'), { ssr: false })

// Sample equirectangular rooms (the same demo assets /test-tour uses) until listings carry their own.
export const SAMPLE_PANORAMAS = [
  'https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg',
  'https://photo-sphere-viewer-data.netlify.app/assets/sphere-small.jpg',
]

export default function TourLauncher({ className, children }: { className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        {children}
      </button>
      {open && <PanoViewer photos={SAMPLE_PANORAMAS} title="Sample 360° tour · Akoka" onClose={() => setOpen(false)} />}
    </>
  )
}
