'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'

// Pass positioning in className (e.g. 'absolute inset-0'). A drag-to-look-around preview: the photo is wider than its frame and pans with the pointer.
export default function DragPan({ src, alt, className = '', sizes = '100vw' }: { src: string; alt: string; className?: string; sizes?: string }) {
  const [x, setX] = useState(50)
  const start = useRef<{ px: number; x: number } | null>(null)

  return (
    <div
      className={`cursor-grab touch-pan-y select-none overflow-hidden active:cursor-grabbing ${className}`}
      onPointerDown={(e) => {
        start.current = { px: e.clientX, x }
        e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (!start.current) return
        const w = e.currentTarget.clientWidth || 1
        const next = start.current.x - ((e.clientX - start.current.px) / w) * 100
        setX(Math.max(0, Math.min(100, next)))
      }}
      onPointerUp={() => (start.current = null)}
      onPointerCancel={() => (start.current = null)}
      role="img"
      aria-label={alt}
    >
      <div className="absolute inset-y-0 left-0 w-[160%]" style={{ transform: `translateX(-${x * 0.375}%)` }}>
        <Image src={src} alt="" fill sizes={sizes} className="pointer-events-none object-cover" draggable={false} />
      </div>
    </div>
  )
}
