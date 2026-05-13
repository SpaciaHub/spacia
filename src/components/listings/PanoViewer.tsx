'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import type { Viewer } from '@photo-sphere-viewer/core'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'

interface Props {
  photos: string[]
  title: string
  onClose: () => void
}

export default function PanoViewer({ photos, title, onClose }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<Viewer | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let destroyed = false

    async function init() {
      if (!containerRef.current || !photos[activeIndex]) return

      // Destroy previous instance
      if (viewerRef.current) {
        try { viewerRef.current.destroy() } catch {}
        viewerRef.current = null
      }

      setLoading(true)
      setError('')

      try {
        const { Viewer } = await import('@photo-sphere-viewer/core')

        if (destroyed) return

        const viewer = new Viewer({
          container: containerRef.current!,
          panorama: photos[activeIndex],
          navbar: false,
          defaultZoomLvl: 0,
          minFov: 30,
          maxFov: 90,
          mousewheel: true,
          touchmoveTwoFingers: false,
          moveSpeed: 1.2,
          loadingImg: undefined,
          loadingTxt: '',
        })

        viewerRef.current = viewer

        viewer.addEventListener('ready', () => {
          if (!destroyed) setLoading(false)
        }, { once: true })

        // Fallback in case ready never fires
        setTimeout(() => {
          if (!destroyed) setLoading(false)
        }, 4000)

      } catch {
        if (!destroyed) {
          setError('Failed to load viewer')
          setLoading(false)
        }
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

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setActiveIndex((i) => Math.min(photos.length - 1, i + 1))
      if (e.key === 'ArrowLeft') setActiveIndex((i) => Math.max(0, i - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, photos.length])

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col" style={{ height: '100dvh' }}>
      {/* Top bar */}
      <div className="absolute top-0 inset-x-0 z-10 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
        <div className="flex items-center gap-3 pointer-events-auto">
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 text-white/80 hover:text-white text-sm transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>
          <span className="text-white/40 hidden sm:block">|</span>
          <span className="text-white text-sm font-medium hidden sm:block truncate max-w-xs">{title}</span>
        </div>
        <div className="flex items-center gap-3 pointer-events-auto">
          <span className="text-white/50 text-xs hidden sm:block">Drag to look around · Scroll to zoom</span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>

      {/* Panorama container — must have explicit pixel height */}
      <div className="relative flex-1" style={{ height: 'calc(100dvh - 0px)' }}>
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950 z-10 gap-3">
            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-zinc-400 text-sm">Loading 360° view…</p>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-zinc-950 z-10">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}
        <div
          ref={containerRef}
          style={{ width: '100%', height: '100%', display: 'block' }}
        />
      </div>

      {/* Bottom bar */}
      {photos.length > 1 && (
        <div className="absolute bottom-0 inset-x-0 z-10 bg-gradient-to-t from-black/90 to-transparent pb-4 pt-10 px-4 pointer-events-none">
          <div className="flex items-center justify-center gap-2 overflow-x-auto pointer-events-auto">
            {photos.map((url, i) => (
              <button
                key={i}
                onClick={() => setActiveIndex(i)}
                className={`shrink-0 w-16 h-11 rounded-lg overflow-hidden border-2 transition-all ${
                  i === activeIndex ? 'border-white scale-105' : 'border-transparent opacity-60 hover:opacity-90'
                }`}
              >
                <Image src={url} alt="" fill sizes="64px" className="object-cover" />
              </button>
            ))}
          </div>
          <div className="flex items-center justify-center gap-3 mt-3 pointer-events-auto">
            <button
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              disabled={activeIndex === 0}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 transition-colors"
            >
              <ChevronLeft className="w-4 h-4 text-white" />
            </button>
            <span className="text-white/60 text-xs tabular-nums">{activeIndex + 1} / {photos.length}</span>
            <button
              onClick={() => setActiveIndex((i) => Math.min(photos.length - 1, i + 1))}
              disabled={activeIndex === photos.length - 1}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 transition-colors"
            >
              <ChevronRight className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
