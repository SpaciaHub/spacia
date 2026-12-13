// @ts-nocheck
'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import * as THREE from 'three'
import { MO_ROOMS, nairaShort } from '../moment/content'
import { helixPhotoUrl } from './helixPhotos'

const PER_TURN = 7
const CARDS = 28
const RISE = 0.78 // vertical step between cards
const CARD_W = 3.1
const CARD_H = 2.18

// A caption strip under the photo, drawn into the same texture as the photo.
// The photo is cropped once per room, then copied into each card that uses it.
function croppedPhoto(img: HTMLImageElement) {
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 390
  const g = c.getContext('2d')!
  const s = Math.max(c.width / img.width, c.height / img.height)
  const w = img.width * s
  const h = img.height * s
  g.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h)
  return c
}

function cardTexture(photo: HTMLCanvasElement, caption: string) {
  const c = document.createElement('canvas')
  c.width = 640
  c.height = 450
  const g = c.getContext('2d')!
  const photoH = 390
  g.drawImage(photo, 0, 0)
  g.fillStyle = '#121211'
  g.fillRect(0, photoH, c.width, c.height - photoH)
  g.font = '500 21px ui-monospace, SFMono-Regular, Menlo, monospace'
  g.fillStyle = '#f1efe8'
  g.fillText(caption.toUpperCase(), 18, photoH + 38)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

// Room photos spiral around a vertical axis. Drag or swipe to spin, arrow keys to turn, Home to reset. Scrolling lifts the spiral.
// Moment's room spiral, tuned to load faster: smaller photos, one crop per photo, capped pixel ratio.
export default function SfHelix({ className = '' }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const el = host.current
    if (!el) return
    if (reduce || !hasWebGL()) {
      setFallback(true)
      return
    }

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    // 1.25x keeps the photos sharp in motion and leaves the GPU room to scroll the page smoothly.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    el.appendChild(renderer.domElement)
    renderer.domElement.style.display = 'block'

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100)
    camera.position.set(0, 0.6, 15)

    const tilt = new THREE.Group()
    tilt.rotation.z = -0.12
    tilt.rotation.x = 0.08
    scene.add(tilt)
    const spiral = new THREE.Group()
    tilt.add(spiral)

    const materials: THREE.MeshBasicMaterial[] = []
    const geometries: THREE.BufferGeometry[] = []
    const textures: THREE.Texture[] = []
    const meshes: THREE.Mesh[] = []
    const total = CARDS * RISE

    for (let i = 0; i < CARDS; i++) {
      const y = i * RISE - total / 2
      // Wider at the top, like a funnel.
      const r = 4.2 + (y + total / 2) * 0.12
      const len = CARD_W / r
      const theta = (i / PER_TURN) * Math.PI * 2
      const geo = new THREE.CylinderGeometry(r, r, CARD_H, 24, 1, true, theta - len / 2, len)
      const mat = new THREE.MeshBasicMaterial({ color: 0x2a2a27, side: THREE.DoubleSide, transparent: true, opacity: 1 })
      const mesh = new THREE.Mesh(geo, mat)
      mesh.position.y = y
      mesh.userData.baseY = y
      spiral.add(mesh)
      geometries.push(geo)
      materials.push(mat)
      meshes.push(mesh)
    }

    // Load each photo once, then give every card its own captioned texture.
    let disposed = false
    MO_ROOMS.forEach((room, ri) => {
      const img = new window.Image()
      img.decoding = 'async'
      // A 640px copy from the image optimiser, not the full-size original.
      img.src = helixPhotoUrl(room.photo)
      img.onload = () => {
        if (disposed) return
        const photo = croppedPhoto(img)
        for (let i = ri; i < CARDS; i += MO_ROOMS.length) {
          const t = cardTexture(photo, `${room.type} · ${room.area} · ${nairaShort(room.rent)}/yr`)
          textures.push(t)
          materials[i].map = t
          materials[i].color.set(0xffffff)
          materials[i].needsUpdate = true
        }
      }
    })

    // Spin state
    let angle = 0
    let velocity = 0
    const AUTO = 0.0016
    let dragging = false
    let lastX = 0
    let lastT = 0
    let visible = true
    let scrollLift = 0

    const onDown = (e: PointerEvent) => {
      dragging = true
      lastX = e.clientX
      lastT = performance.now()
      el.setPointerCapture(e.pointerId)
      el.style.cursor = 'grabbing'
    }
    const onMove = (e: PointerEvent) => {
      if (!dragging) return
      const now = performance.now()
      const dx = e.clientX - lastX
      const d = (dx / Math.max(el.clientWidth, 1)) * Math.PI * 1.4
      angle += d
      velocity = d / Math.max((now - lastT) / 16.7, 1)
      lastX = e.clientX
      lastT = now
    }
    const onUp = () => {
      dragging = false
      el.style.cursor = ''
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') velocity += 0.05
      else if (e.key === 'ArrowLeft') velocity -= 0.05
      else if (e.key === 'Home') {
        angle = 0
        velocity = 0
      } else return
      e.preventDefault()
    }
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('keydown', onKey)

    const onScroll = () => {
      scrollLift = Math.min(window.scrollY / Math.max(window.innerHeight, 1), 1.5)
    }
    window.addEventListener('scroll', onScroll, { passive: true })

    const resize = () => {
      const w = el.clientWidth
      const h = el.clientHeight
      renderer.setSize(w, h, false)
      renderer.domElement.style.width = `${w}px`
      renderer.domElement.style.height = `${h}px`
      camera.aspect = w / Math.max(h, 1)
      // Pull back on narrow screens so the spiral still fits.
      camera.position.z = w < 640 ? 24 : w < 1024 ? 18 : 14.5
      camera.updateProjectionMatrix()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(el)
    resize()

    let raf = 0
    // Off screen the loop stops completely, so scrolling the rest of the page has the GPU to itself.
    const io = new IntersectionObserver(([entry]) => {
      const was = visible
      visible = entry.isIntersecting
      if (visible && !was) {
        cancelAnimationFrame(raf)
        raf = requestAnimationFrame(tick)
      }
    })
    io.observe(el)

    const tmp = new THREE.Vector3()
    const tick = () => {
      if (!visible) return
      raf = requestAnimationFrame(tick)
      if (!dragging) {
        velocity *= 0.95
        angle += velocity + AUTO
      }
      spiral.rotation.y = angle
      spiral.position.y = scrollLift * 3.2
      // Fade cards on the far side so the front reads clearly.
      for (const m of meshes) {
        const mat = m.material as THREE.MeshBasicMaterial
        const geo = m.geometry as THREE.CylinderGeometry
        const mid = geo.parameters.thetaStart + geo.parameters.thetaLength / 2 + angle
        tmp.set(Math.sin(mid), 0, Math.cos(mid))
        mat.opacity = 0.22 + 0.78 * Math.pow((tmp.z + 1) / 2, 1.2)
      }
      renderer.render(scene, camera)
    }
    tick()

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('scroll', onScroll)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('keydown', onKey)
      geometries.forEach((g) => g.dispose())
      materials.forEach((m) => m.dispose())
      textures.forEach((t) => t.dispose())
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [reduce])

  if (fallback) {
    return (
      <div className={`${className} flex items-center gap-3 overflow-x-auto px-5 no-scrollbar`} aria-label="Sample rooms">
        {MO_ROOMS.map((r) => (
          <figure key={r.photo} className="relative h-[46%] w-[260px] shrink-0 overflow-hidden rounded-md">
            <Image src={r.photo} priority alt={`Sample ${r.type.toLowerCase()} in ${r.area}`} fill sizes="260px" className="object-cover" />
          </figure>
        ))}
      </div>
    )
  }

  return (
    <div
      ref={host}
      tabIndex={0}
      role="img"
      aria-label="Sample room photos in a spiral. Drag or use the arrow keys to turn it, Home to reset."
      className={`${className} cursor-grab touch-pan-y select-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--mo-signal)]`}
    />
  )
}
