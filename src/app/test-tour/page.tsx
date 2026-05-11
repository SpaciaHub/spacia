'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'

const PanoViewer = dynamic(() => import('@/components/listings/PanoViewer'), { ssr: false })

// Free equirectangular sample images from Photo Sphere Viewer's demo assets
const SAMPLES = [
  {
    label: 'Living room',
    url: 'https://photo-sphere-viewer-data.netlify.app/assets/sphere.jpg',
  },
  {
    label: 'Bedroom',
    url: 'https://photo-sphere-viewer-data.netlify.app/assets/sphere-small.jpg',
  },
]

export default function TestTourPage() {
  const [open, setOpen] = useState(false)

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4">
      {open && (
        <PanoViewer
          photos={SAMPLES.map((s) => s.url)}
          title="Sample Property — UNILAG Area"
          onClose={() => setOpen(false)}
        />
      )}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 max-w-sm w-full text-center">
        <p className="text-zinc-500 text-xs uppercase tracking-widest mb-2">Test page</p>
        <h1 className="text-xl font-bold text-white mb-2">360° Tour Viewer</h1>
        <p className="text-zinc-400 text-sm mb-6">
          Opens the PanoViewer with 2 sample equirectangular rooms. Drag to look around, scroll to zoom, use the thumbnail strip to switch rooms.
        </p>
        <button
          onClick={() => setOpen(true)}
          className="w-full bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors"
        >
          Open 3D Tour
        </button>
      </div>
    </div>
  )
}
