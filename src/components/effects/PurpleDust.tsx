'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'

const PARTICLE_COUNT = 620
const SCATTER_RADIUS = 0.34

export default function PurpleDust() {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10)
    camera.position.z = 2

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    renderer.setClearColor(0x000000, 0)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    mount.appendChild(renderer.domElement)

    const positions = new Float32Array(PARTICLE_COUNT * 3)
    const basePositions = new Float32Array(PARTICLE_COUNT * 3)
    const velocities = new Float32Array(PARTICLE_COUNT * 3)
    const sizes = new Float32Array(PARTICLE_COUNT)

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const i3 = i * 3
      const x = (Math.random() - 0.5) * 2.4
      const y = (Math.random() - 0.5) * 2.2
      const z = (Math.random() - 0.5) * 0.2

      positions[i3] = x
      positions[i3 + 1] = y
      positions[i3 + 2] = z
      basePositions[i3] = x
      basePositions[i3 + 1] = y
      basePositions[i3 + 2] = z
      sizes[i] = Math.random() * 0.024 + 0.012
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

    const material = new THREE.PointsMaterial({
      color: 0xa78bfa,
      size: 0.022,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    const points = new THREE.Points(geometry, material)
    scene.add(points)

    const pointer = new THREE.Vector2(10, 10)
    let pointerActive = false
    let pointerTimer = 0
    let frame = 0
    const start = performance.now()

    function resize() {
      const width = window.innerWidth
      const height = window.innerHeight
      renderer.setSize(width, height)
      camera.left = -width / height
      camera.right = width / height
      camera.top = 1
      camera.bottom = -1
      camera.updateProjectionMatrix()
    }

    function updatePointer(event: PointerEvent) {
      const aspect = window.innerWidth / window.innerHeight
      pointer.x = (event.clientX / window.innerWidth - 0.5) * 2 * aspect
      pointer.y = -(event.clientY / window.innerHeight - 0.5) * 2
      pointerActive = true
      window.clearTimeout(pointerTimer)
      pointerTimer = window.setTimeout(() => {
        pointerActive = false
      }, 650)
    }

    function animate(now: number) {
      const elapsed = (now - start) / 1000
      const positionAttr = geometry.getAttribute('position') as THREE.BufferAttribute

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3
        const baseX = basePositions[i3]
        const baseY = basePositions[i3 + 1]
        const driftX = Math.sin(elapsed * 0.35 + i * 0.37) * 0.018
        const driftY = Math.cos(elapsed * 0.28 + i * 0.29) * 0.018
        const targetX = baseX + driftX
        const targetY = baseY + driftY

        if (pointerActive) {
          const dx = positions[i3] - pointer.x
          const dy = positions[i3 + 1] - pointer.y
          const dist = Math.sqrt(dx * dx + dy * dy)

          if (dist < SCATTER_RADIUS) {
            const force = (1 - dist / SCATTER_RADIUS) * 0.026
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
      points.rotation.z = Math.sin(elapsed * 0.08) * 0.015
      renderer.render(scene, camera)
      frame = requestAnimationFrame(animate)
    }

    resize()
    frame = requestAnimationFrame(animate)
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', updatePointer, { passive: true })
    window.addEventListener('pointerdown', updatePointer, { passive: true })

    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(pointerTimer)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', updatePointer)
      window.removeEventListener('pointerdown', updatePointer)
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
      className="pointer-events-none fixed inset-0 z-30 opacity-90 mix-blend-screen"
    />
  )
}
