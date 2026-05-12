'use client'

import { useEffect, useRef, useState } from 'react'
import type { Viewer } from '@photo-sphere-viewer/core'
import { ChevronLeft, ChevronRight, CheckCircle, AlertTriangle } from 'lucide-react'

interface Props {
  photos: string[]
}

export default function PanoPreview({ photos }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<Viewer | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading')

  useEffect(() => {
    if (!photos.length) return
    setActiveIndex(0)
  }, [photos.length])

  useEffect(() => {
    let destroyed = false

    async function init() {
      if (!containerRef.current || !photos[activeIndex]) return

      if (viewerRef.current) {
        try { viewerRef.current.destroy() } catch {}
        viewerRef.current = null
      }

      setStatus('loading')

      try {
        const { Viewer } = await import('@photo-sphere-viewer/core')
        if (destroyed) return

        const viewer = new Viewer({
          container: containerRef.current!,
          panorama: photos[activeIndex],
          navbar: false,
          defaultZoomLvl: 0,
          minFov: 40,
          maxFov: 80,
          mousewheel: true,
          touchmoveTwoFingers: false,
          moveSpeed: 1.2,
          loadingImg: undefined,
          loadingTxt: '',
        })

        viewerRef.current = viewer

        viewer.addEventListener('ready', () => {
          if (!destroyed) setStatus('ok')
        }, { once: true })

        // Fallback
        setTimeout(() => {
          if (!destroyed) setStatus('ok')
        }, 5000)

      } catch {
        if (!destroyed) setStatus('error')
      }
    }

    init()

    return () => {
      destroyed = true
      if (viewerRef.current) {
        try { viewerRef.current.destroy() } catch {}
        viewerRef.current = null
      }
    }
  }, [activeIndex, photos])

  if (!photos.length) return null

  return (
    <div className="mt-3 space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-zinc-400">Preview — drag to check it looks right</p>
        {status === 'ok' && (
          <span className="flex items-center gap-1 text-xs text-green-400">
            <CheckCircle className="w-3 h-3" />
            Looks good
          </span>
        )}
        {status === 'error' && (
          <span className="flex items-center gap-1 text-xs text-red-400">
            <AlertTriangle className="w-3 h-3" />
            Failed to render — may not be equirectangular
          </span>
        )}
      </div>

      {/* Viewer box */}
      <div className="relative rounded-xl overflow-hidden border border-zinc-700" style={{ height: 220 }}>
        {status === 'loading' && (
          <div className="absolute inset-0 flex items-center justify-center bg-zinc-900 z-10">
            <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

        {/* Room switcher overlay */}
        {photos.length > 1 && (
          <div className="absolute bottom-2 inset-x-2 flex items-center justify-between z-10">
            <button
              type="button"
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              disabled={activeIndex === 0}
              className="p-1 rounded-full bg-black/60 hover:bg-black/80 disabled:opacity-30 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5 text-white" />
            </button>
            <span className="text-white text-xs bg-black/60 px-2 py-0.5 rounded-full tabular-nums">
              {activeIndex + 1} / {photos.length}
            </span>
            <button
              type="button"
              onClick={() => setActiveIndex((i) => Math.min(photos.length - 1, i + 1))}
              disabled={activeIndex === photos.length - 1}
              className="p-1 rounded-full bg-black/60 hover:bg-black/80 disabled:opacity-30 transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5 text-white" />
            </button>
          </div>
        )}
      </div>

      {status === 'ok' && (
        <p className="text-xs text-zinc-500">
          If the view looks distorted or flat, the image may not be equirectangular. Use a 360° camera or the Google Street View app.
        </p>
      )}
    </div>
  )
}
