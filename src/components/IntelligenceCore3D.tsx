import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

interface IntelligenceCore3DProps {
  className?: string
}

/**
 * Interactive Three.js 3D Intelligence Core for the Placement Quest hero.
 * - Brushed metallic compass centerpiece
 * - Translucent glass orbital rings
 * - Four floating geometric nodes (Aptitude, Coding, Verbal, Core CS)
 * - Mouse-responsive parallax, IntersectionObserver pause, DPR cap,
 *   mobile geometry scaling, prefers-reduced-motion static frame,
 *   and automatic graceful SVG fallback when WebGL is unavailable.
 */
const IntelligenceCore3D: React.FC<IntelligenceCore3DProps> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [webglFailed, setWebglFailed] = useState(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // Check WebGL availability cleanly before initializing Three.js
    let testCanvas: HTMLCanvasElement | null = document.createElement('canvas')
    const gl =
      testCanvas.getContext('webgl2') ||
      testCanvas.getContext('webgl') ||
      testCanvas.getContext('experimental-webgl')
    testCanvas = null
    if (!gl) {
      setWebglFailed(true)
      return
    }

    const isMobile = window.innerWidth < 768
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      setWebglFailed(true)
      return
    }

    const width = Math.max(240, container.clientWidth)
    const height = Math.max(240, container.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2))
    renderer.setSize(width, height)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100)
    camera.position.set(0, 0.4, 7.2)

    // Lighting — soft ambient + indigo/violet key + cyan rim
    const ambient = new THREE.AmbientLight(0x94a3b8, 0.65)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(0xf1f5f9, 1.5)
    keyLight.position.set(5, 6, 5)
    scene.add(keyLight)

    const cyanLight = new THREE.PointLight(0x22d3ee, 2.2, 18)
    cyanLight.position.set(-4, 2.2, 3.5)
    scene.add(cyanLight)

    const violetLight = new THREE.PointLight(0x8b5cf6, 2.1, 18)
    violetLight.position.set(4, -2.2, 3)
    scene.add(violetLight)

    const root = new THREE.Group()
    scene.add(root)

    // Track disposable resources
    const geometries: THREE.BufferGeometry[] = []
    const materials: THREE.Material[] = []

    const track = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g)
      return g
    }
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m)
      return m
    }

    // 1. Central metallic compass-inspired core
    const coreGeo = track(new THREE.OctahedronGeometry(1.05, 0))
    const coreMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.9,
        roughness: 0.22,
        emissive: 0x1e1b4b,
        emissiveIntensity: 0.35,
      })
    )
    const core = new THREE.Mesh(coreGeo, coreMat)
    core.scale.set(0.85, 1.25, 0.85)
    root.add(core)

    // Subtle inner wireframe shell for technical depth
    const wireGeo = track(new THREE.IcosahedronGeometry(1.42, isMobile ? 0 : 1))
    const wireMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x6366f1,
        wireframe: true,
        transparent: true,
        opacity: 0.2,
      })
    )
    const wireShell = new THREE.Mesh(wireGeo, wireMat)
    root.add(wireShell)

    // Equatorial compass needle accents (4 metallic spikes)
    const spikeGeo = track(new THREE.ConeGeometry(0.14, 0.72, 4))
    const spikeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        metalness: 0.8,
        roughness: 0.18,
        emissive: 0x0891b2,
        emissiveIntensity: 0.45,
      })
    )
    for (let i = 0; i < 4; i++) {
      const spike = new THREE.Mesh(spikeGeo, spikeMat)
      const angle = (i * Math.PI) / 2
      spike.position.set(Math.cos(angle) * 1.18, 0, Math.sin(angle) * 1.18)
      spike.rotation.z = -Math.PI / 2
      spike.rotation.y = -angle
      root.add(spike)
    }

    // 2. Translucent glass orbital rings
    const segs = isMobile ? 48 : 80
    const ring1Geo = track(new THREE.TorusGeometry(2.05, 0.032, 16, segs))
    const ring1Mat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x6366f1,
        metalness: 0.25,
        roughness: 0.12,
        transmission: 0.4,
        transparent: true,
        opacity: 0.78,
        emissive: 0x4f46e5,
        emissiveIntensity: 0.35,
      })
    )
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat)
    ring1.rotation.x = Math.PI / 2.6
    ring1.rotation.y = 0.25
    root.add(ring1)

    const ring2Geo = track(new THREE.TorusGeometry(2.45, 0.024, 16, segs))
    const ring2Mat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x22d3ee,
        metalness: 0.2,
        roughness: 0.1,
        transparent: true,
        opacity: 0.65,
        emissive: 0x0891b2,
        emissiveIntensity: 0.32,
      })
    )
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat)
    ring2.rotation.x = -Math.PI / 3.1
    ring2.rotation.z = 0.4
    root.add(ring2)

    const ring3Geo = track(new THREE.TorusGeometry(1.65, 0.015, 12, segs))
    const ring3Mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x8b5cf6,
        transparent: true,
        opacity: 0.42,
      })
    )
    const ring3 = new THREE.Mesh(ring3Geo, ring3Mat)
    ring3.rotation.y = Math.PI / 2.4
    root.add(ring3)

    // 3. Four floating geometric nodes: Aptitude, Coding, Verbal, Core CS
    const nodeSpecs = [
      { geo: new THREE.BoxGeometry(0.32, 0.32, 0.32), color: 0x6366f1, radius: 2.35, speed: 0.55, phase: 0, yAmp: 0.35 },
      { geo: new THREE.OctahedronGeometry(0.24, 0), color: 0x22d3ee, radius: 2.15, speed: -0.45, phase: 1.7, yAmp: 0.42 },
      { geo: new THREE.TetrahedronGeometry(0.26, 0), color: 0x8b5cf6, radius: 2.55, speed: 0.38, phase: 3.3, yAmp: 0.3 },
      { geo: new THREE.DodecahedronGeometry(0.22, 0), color: 0x34d399, radius: 1.95, speed: -0.5, phase: 4.8, yAmp: 0.48 },
    ]
    const nodes = nodeSpecs.map((spec) => {
      const mesh = new THREE.Mesh(
        track(spec.geo),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: spec.color,
            metalness: 0.65,
            roughness: 0.2,
            emissive: spec.color,
            emissiveIntensity: 0.45,
          })
        )
      )
      root.add(mesh)
      return { mesh, ...spec }
    })

    // Subtle ambient star dust (reduced on mobile)
    const particleCount = isMobile ? 45 : 90
    const pPositions = new Float32Array(particleCount * 3)
    for (let i = 0; i < particleCount; i++) {
      const r = 2.6 + Math.random() * 2.8
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      pPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      pPositions[i * 3 + 2] = r * Math.cos(phi)
    }
    const pGeo = track(new THREE.BufferGeometry())
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3))
    const pMat = trackMat(
      new THREE.PointsMaterial({
        color: 0x94a3b8,
        size: isMobile ? 0.035 : 0.04,
        transparent: true,
        opacity: 0.45,
      })
    )
    const dust = new THREE.Points(pGeo, pMat)
    root.add(dust)

    // Pointer parallax state
    let targetX = 0
    let targetY = 0
    let currentX = 0
    let currentY = 0
    const onPointerMove = (e: PointerEvent) => {
      if (prefersReduced) return
      const rect = container.getBoundingClientRect()
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1
      targetX = Math.max(-1, Math.min(1, nx)) * 0.42
      targetY = Math.max(-1, Math.min(1, ny)) * 0.28
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    // Resize observer
    const onResize = () => {
      const w = Math.max(240, container.clientWidth)
      const h = Math.max(240, container.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    const resizeObserver = new ResizeObserver(onResize)
    resizeObserver.observe(container)

    // Pause when out of viewport or tab hidden
    let inView = true
    let tabVisible = !document.hidden
    let rafId = 0
    const clock = new THREE.Clock()

    const renderFrame = (elapsed: number) => {
      core.rotation.y = elapsed * 0.32
      core.rotation.x = Math.sin(elapsed * 0.25) * 0.12
      wireShell.rotation.y = -elapsed * 0.14
      wireShell.rotation.x = elapsed * 0.1
      ring1.rotation.z = elapsed * 0.22
      ring2.rotation.y = -elapsed * 0.18
      ring3.rotation.x = elapsed * 0.15
      dust.rotation.y = elapsed * 0.04

      for (const n of nodes) {
        const a = elapsed * n.speed + n.phase
        n.mesh.position.set(
          Math.cos(a) * n.radius,
          Math.sin(elapsed * 0.9 + n.phase) * n.yAmp,
          Math.sin(a) * (n.radius * 0.72)
        )
        n.mesh.rotation.x = elapsed * 0.7 + n.phase
        n.mesh.rotation.y = elapsed * 0.5
      }

      currentX += (targetX - currentX) * 0.05
      currentY += (targetY - currentY) * 0.05
      root.rotation.y = currentX
      root.rotation.x = currentY

      renderer.render(scene, camera)
    }

    const loop = () => {
      if (!inView || !tabVisible || prefersReduced) {
        rafId = 0
        return
      }
      renderFrame(clock.getElapsedTime())
      rafId = requestAnimationFrame(loop)
    }

    // Initial crisp frame (even for prefers-reduced-motion)
    renderFrame(1.2)
    if (!prefersReduced) {
      rafId = requestAnimationFrame(loop)
    }

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true
        if (inView && tabVisible && !prefersReduced && !rafId) {
          rafId = requestAnimationFrame(loop)
        }
      },
      { threshold: 0.05 }
    )
    io.observe(container)

    const onVisibility = () => {
      tabVisible = !document.hidden
      if (inView && tabVisible && !prefersReduced && !rafId) {
        rafId = requestAnimationFrame(loop)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      io.disconnect()
      resizeObserver.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('visibilitychange', onVisibility)
      geometries.forEach((g) => g.dispose())
      materials.forEach((m) => m.dispose())
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  // Static fallback when WebGL is unavailable or disabled
  if (webglFailed) {
    return (
      <div
        className={`relative flex items-center justify-center ${className}`}
        aria-hidden="true"
      >
        <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-[#6366F1]/40 rotate-12" />
          <div className="absolute inset-5 rounded-full border border-[#22D3EE]/35 -rotate-12" />
          <div className="w-24 h-24 rotate-45 rounded-xl bg-gradient-to-br from-slate-200 via-indigo-400 to-cyan-400 opacity-90 shadow-2xl shadow-indigo-500/30" />
        </div>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`relative w-full h-full select-none ${className}`}
    />
  )
}

export default IntelligenceCore3D
