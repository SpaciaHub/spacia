'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/* Warm-palette fork of PurpleDust, scoped down for use as a bounded ambient
   accent (hero / empty-state) rather than a persistent full-page field:
   fewer particles, capped DPR, paused off-screen and off-tab. */
const PARTICLE_COUNT = 1500
const SCATTER_RADIUS = 0.42

export default function DustMotes() {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (window.innerWidth < 480) return
    const container = mount

    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
    camera.position.z = 2

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    renderer.setClearColor(0x000000, 0)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    container.appendChild(renderer.domElement)

    const positions = new Float32Array(PARTICLE_COUNT * 3)
    const basePositions = new Float32Array(PARTICLE_COUNT * 3)
    const velocities = new Float32Array(PARTICLE_COUNT * 3)
    const sizes = new Float32Array(PARTICLE_COUNT)

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3
      const x = (Math.random() - 0.5) * 2.2
      const y = (Math.random() - 0.5) * 4.8
      const z = (Math.random() - 0.5) * 0.2

      positions[i3] = x
      positions[i3 + 1] = y
      positions[i3 + 2] = z
      basePositions[i3] = x
      basePositions[i3 + 1] = y
      basePositions[i3 + 2] = z
      sizes[i] = Math.random() * 0.03 + 0.014
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

    const material = new THREE.PointsMaterial({
      color: 0xd9a066,
      size: 0.03,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    const points = new THREE.Points(geometry, material)
    scene.add(points)

    const pointer = new THREE.Vector2(10, 10)
    let pointerActive = false
    let pointerTimer = 0
    let frame = 0
    let running = true
    const start = performance.now()

    function resize() {
      const width = container.clientWidth || window.innerWidth
      const height = container.clientHeight || window.innerHeight
      renderer.setSize(width, height)
      const verticalSpan = Math.max(1, height / Math.max(width, 1))
      camera.left = -1
      camera.right = 1
      camera.top = verticalSpan
      camera.bottom = -verticalSpan
      camera.updateProjectionMatrix()
    }

    function updatePointer(event: PointerEvent) {
      const rect = container.getBoundingClientRect()
      const width = rect.width || window.innerWidth
      const height = rect.height || window.innerHeight
      const verticalSpan = Math.max(1, height / Math.max(width, 1))
      pointer.x = ((event.clientX - rect.left) / width - 0.5) * 2
      pointer.y = -((event.clientY - rect.top) / height - 0.5) * 2 * verticalSpan
      pointerActive = true
      window.clearTimeout(pointerTimer)
      pointerTimer = window.setTimeout(() => {
        pointerActive = false
      }, 650)
    }

    function animate(now: number) {
      if (!running) return
      const elapsed = (now - start) / 1000
      const positionAttr = geometry.getAttribute('position') as THREE.BufferAttribute

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3
        const baseX = basePositions[i3]
        const baseY = basePositions[i3 + 1]
        const driftX = Math.sin(elapsed * 0.3 + i * 0.37) * 0.026
        const driftY = Math.cos(elapsed * 0.24 + i * 0.29) * 0.03
        const targetX = baseX + driftX
        const targetY = baseY + driftY

        if (pointerActive) {
          const dx = positions[i3] - pointer.x
          const dy = positions[i3 + 1] - pointer.y
          const dist = Math.sqrt(dx * dx + dy * dy)

          if (dist < SCATTER_RADIUS) {
            const force = (1 - dist / SCATTER_RADIUS) * 0.022
            velocities[i3] += (dx / Math.max(dist, 0.001)) * force
            velocities[i3 + 1] += (dy / Math.max(dist, 0.001)) * force
          }
        }

        velocities[i3] += (targetX - positions[i3]) * 0.004
        velocities[i3 + 1] += (targetY - positions[i3 + 1]) * 0.004
        velocities[i3] *= 0.94
        velocities[i3 + 1] *= 0.94
        positions[i3] += velocities[i3]
        positions[i3 + 1] += velocities[i3 + 1]
      }

      positionAttr.needsUpdate = true
      points.rotation.z = Math.sin(elapsed * 0.07) * 0.012
      renderer.render(scene, camera)
      frame = requestAnimationFrame(animate)
    }

    function start_() {
      if (running) return
      running = true
      frame = requestAnimationFrame(animate)
    }
    function stop_() {
      running = false
      cancelAnimationFrame(frame)
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) start_()
        else stop_()
      },
      { threshold: 0.01 },
    )
    io.observe(container)

    function onVisibility() {
      if (document.hidden) stop_()
      else start_()
    }

    resize()
    frame = requestAnimationFrame(animate)
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', updatePointer, { passive: true })
    window.addEventListener('pointerdown', updatePointer, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      stop_()
      io.disconnect()
      window.clearTimeout(pointerTimer)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', updatePointer)
      window.removeEventListener('pointerdown', updatePointer)
      document.removeEventListener('visibilitychange', onVisibility)
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-90 mix-blend-screen"
    />
  )
}
