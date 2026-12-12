'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Expand, Images, Map as MapIcon, Rotate3d, X } from 'lucide-react'
import SfRoute from './SfRoute'

type Mode = 'photos' | 'map'

interface Props {
  title: string
  photos: string[]
  tourCount: number
  hasTour: boolean
  onOpenTour: () => void
  route: { minutes: number; gate: string; university: string; area: string }
}

const pad = (n: number) => String(n).padStart(2, '0')

// The detail page's media: a swipeable photo track with a pinned filmstrip, a walk-to-campus map mode,
// the 360° tour one tap away, and a full-screen viewer.
export default function SfMediaStage({ title, photos, tourCount, hasTour, onOpenTour, route }: Props) {
  const [mode, setMode] = useState<Mode>(photos.length ? 'photos' : 'map')
  const [active, setActive] = useState(0)
  const [full, setFull] = useState(false)
  const track = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLDivElement>(null)

  const go = useCallback(
    (i: number, smooth = true) => {
      const next = (i + photos.length) % photos.length
      setActive(next)
      const el = track.current
      if (el) el.scrollTo({ left: next * el.clientWidth, behavior: smooth ? 'smooth' : 'auto' })
    },
    [photos.length],
  )

  // Keep the index in step with swipes.
  function onScroll() {
    const el = track.current
    if (!el) return
    const i = Math.round(el.scrollLeft / el.clientWidth)
    if (i !== active) setActive(i)
  }

  // Keep the active thumbnail in view.
  useEffect(() => {
    const thumb = strip.current?.children[active] as HTMLElement | undefined
    thumb?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [active])

  useEffect(() => {
    if (!full) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFull(false)
      if (e.key === 'ArrowRight') setActive((a) => (a + 1) % photos.length)
      if (e.key === 'ArrowLeft') setActive((a) => (a - 1 + photos.length) % photos.length)
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [full, photos.length])

  // Sync the track when closing the full-screen viewer on another photo.
  useEffect(() => {
    if (!full && mode === 'photos') go(active, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [full])

  const tabs: { id: Mode | 'tour'; label: string; icon: React.ElementType; count?: string }[] = [
    ...(photos.length ? [{ id: 'photos' as const, label: 'Photos', icon: Images, count: pad(photos.length) }] : []),
    ...(hasTour ? [{ id: 'tour' as const, label: '360° tour', icon: Rotate3d, count: tourCount > 1 ? `${tourCount} rooms` : undefined }] : []),
    { id: 'map', label: 'Walk to campus', icon: MapIcon, count: `${route.minutes} min` },
  ]

  return (
    <div>
      <div className="relative overflow-hidden rounded-[20px] bg-[var(--ls-photo)] sm:rounded-[24px]">
        <div className="relative aspect-[4/3.4] sm:aspect-[16/9] lg:aspect-auto lg:h-[min(64vh,700px)]">
          <AnimatePresence initial={false} mode="wait">
            {mode === 'photos' ? (
              <motion.div key="photos" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                <div ref={track} onScroll={onScroll} className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain">
                  {photos.map((src, i) => (
                    <button
                      key={src + i}
                      type="button"
                      onClick={() => setFull(true)}
                      className="photo-grain relative h-full w-full shrink-0 snap-center cursor-zoom-in"
                      aria-label={`Open photo ${i + 1} of ${photos.length} full screen`}
                    >
                      <Image src={src} alt={i === 0 ? title : ''} fill priority={i === 0} sizes="(min-width: 1024px) 66vw, 100vw" className="object-cover" />
                    </button>
                  ))}
                </div>

                {photos.length > 1 && (
                  <>
                    <button type="button" onClick={() => go(active - 1)} aria-label="Previous photo" className="absolute left-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#f1efe8]/90 text-[#121211] backdrop-blur-md transition hover:bg-[#f1efe8] sm:flex">
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => go(active + 1)} aria-label="Next photo" className="absolute right-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-[#f1efe8]/90 text-[#121211] backdrop-blur-md transition hover:bg-[#f1efe8] sm:flex">
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </>
                )}

                <div className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-2">
                  <span className="rounded-full bg-[#121211]/80 px-3 py-1.5 font-label text-[11px] tabular-nums tracking-[0.1em] text-[#f1efe8] backdrop-blur-md">
                    {pad(active + 1)} / {pad(photos.length)}
                  </span>
                </div>
                <button type="button" onClick={() => setFull(true)} className="absolute bottom-4 right-4 hidden items-center gap-2 rounded-full bg-[#121211]/80 px-3 py-1.5 font-label text-[11px] uppercase tracking-[0.1em] text-[#f1efe8] backdrop-blur-md hover:bg-[#121211] sm:inline-flex">
                  <Expand className="h-3.5 w-3.5" aria-hidden="true" /> Full screen
                </button>
              </motion.div>
            ) : (
              <motion.div key="map" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                <SfRoute {...route} className="h-full w-full rounded-[20px] sm:rounded-[24px]" />
              </motion.div>
            )}
          </AnimatePresence>

          {hasTour && mode === 'photos' && (
            <motion.button
              type="button"
              onClick={onOpenTour}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="absolute left-1/2 top-4 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-[var(--mo-signal)] px-4 py-2 text-sm font-semibold text-[var(--mo-on-signal)] shadow-[0_12px_30px_-12px_rgb(0_0_0/0.6)] sm:left-auto sm:right-4 sm:translate-x-0"
            >
              <Rotate3d className="h-4 w-4" aria-hidden="true" /> Step inside · 360°
            </motion.button>
          )}
        </div>
      </div>

      {/* Mode tabs and filmstrip */}
      <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="tablist" aria-label="Media" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          {tabs.map((t) => {
            const selected = t.id !== 'tour' && mode === t.id
            const Icon = t.icon
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => (t.id === 'tour' ? onOpenTour() : setMode(t.id))}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                  selected ? 'border-ink bg-ink text-paper' : 'border-line text-ink hover:border-ink'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {t.label}
                {t.count && <span className={`font-label text-[10px] uppercase tracking-[0.1em] ${selected ? 'opacity-70' : 'text-ink-muted'}`}>{t.count}</span>}
              </button>
            )
          })}
        </div>

        {mode === 'photos' && photos.length > 1 && (
          <div ref={strip} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 md:mx-0 md:max-w-[55%] md:px-1">
            {photos.map((src, i) => (
              <button
                key={src + i}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === active}
                className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-lg transition-all duration-300 sm:h-14 sm:w-20 ${
                  i === active ? 'opacity-100 ring-2 ring-[var(--mo-signal)] ring-offset-2 ring-offset-[var(--sp-paper)]' : 'opacity-55 hover:opacity-100'
                }`}
              >
                <Image src={src} alt="" fill sizes="80px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Full-screen viewer */}
      <AnimatePresence>
        {full && photos.length > 0 && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Photos"
            className="fixed inset-0 z-[90] flex flex-col bg-[#0b0b0a] text-[#f1efe8]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="flex items-center justify-between px-4 py-3 sm:px-6">
              <p className="min-w-0 truncate font-label text-[11px] uppercase tracking-[0.12em] text-[#8e8b83]">
                <span className="text-[var(--mo-signal)]">{pad(active + 1)}</span> / {pad(photos.length)} · {title}
              </p>
              <button type="button" onClick={() => setFull(false)} className="inline-flex items-center gap-2 font-label text-[11px] uppercase tracking-[0.12em] hover:text-[var(--mo-signal)]">
                <X className="h-4 w-4" aria-hidden="true" /> Close
              </button>
            </div>
            <div className="relative flex-1">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.div
                  key={active}
                  className="absolute inset-0"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  drag={photos.length > 1 ? 'x' : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.4}
                  onDragEnd={(_, info) => {
                    if (info.offset.x < -60) setActive((a) => (a + 1) % photos.length)
                    if (info.offset.x > 60) setActive((a) => (a - 1 + photos.length) % photos.length)
                  }}
                >
                  <Image src={photos[active]} alt={`${title}, photo ${active + 1}`} fill sizes="100vw" className="object-contain" />
                </motion.div>
              </AnimatePresence>
              {photos.length > 1 && (
                <>
                  <button type="button" onClick={() => setActive((a) => (a - 1 + photos.length) % photos.length)} aria-label="Previous photo" className="absolute left-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/40 hover:bg-black/70 sm:left-6">
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <button type="button" onClick={() => setActive((a) => (a + 1) % photos.length)} aria-label="Next photo" className="absolute right-3 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/40 hover:bg-black/70 sm:right-6">
                    <ArrowRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>
            <div className="no-scrollbar flex justify-center gap-2 overflow-x-auto px-4 py-4">
              {photos.map((src, i) => (
                <button key={src + i} type="button" onClick={() => setActive(i)} aria-label={`Photo ${i + 1}`} className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-md transition-opacity ${i === active ? 'opacity-100 ring-2 ring-[var(--mo-signal)]' : 'opacity-40 hover:opacity-80'}`}>
                  <Image src={src} alt="" fill sizes="64px" className="object-cover" />
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
