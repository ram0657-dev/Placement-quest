import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { useTheme, type ThemeMode } from '../lib/theme'

interface IntelligenceCore3DProps {
  className?: string
}

const PALETTES: Record<
  ThemeMode,
  {
    ambient: number
    ambientInt: number
    key: number
    keyInt: number
    rimA: number
    rimAInt: number
    rimB: number
    rimBInt: number
    core: number
    coreEmissive: number
    coreEmissiveInt: number
    wire: number
    wireOpacity: number
    spike: number
    spikeEmissive: number
    ring1: number
    ring1Emissive: number
    ring2: number
    ring2Emissive: number
    ring3: number
    nodes: number[]
    dust: number
    dustOpacity: number
  }
> = {
  dark: {
    ambient: 0x8a8e89,
    ambientInt: 0.72,
    key: 0xf4f3ee,
    keyInt: 1.45,
    rimA: 0xa9b8a4,
    rimAInt: 2.1,
    rimB: 0x6f846b,
    rimBInt: 1.6,
    core: 0xd8dcd6,
    coreEmissive: 0x282b29,
    coreEmissiveInt: 0.4,
    wire: 0xa9b8a4,
    wireOpacity: 0.24,
    spike: 0xa9b8a4,
    spikeEmissive: 0x465c47,
    ring1: 0xa9b8a4,
    ring1Emissive: 0x465c47,
    ring2: 0xd8dcd6,
    ring2Emissive: 0x282b29,
    ring3: 0x8a8e89,
    nodes: [0xa9b8a4, 0xd8dcd6, 0x79b88b, 0x8a8e89],
    dust: 0xa9b8a4,
    dustOpacity: 0.42,
  },
  light: {
    ambient: 0xf4f3ee,
    ambientInt: 1.05,
    key: 0xffffff,
    keyInt: 1.65,
    rimA: 0x465c47,
    rimAInt: 1.9,
    rimB: 0x8a8e89,
    rimBInt: 1.2,
    core: 0x465c47,
    coreEmissive: 0x1b241c,
    coreEmissiveInt: 0.12,
    wire: 0x465c47,
    wireOpacity: 0.2,
    spike: 0x465c47,
    spikeEmissive: 0x283629,
    ring1: 0x465c47,
    ring1Emissive: 0x2e3f2f,
    ring2: 0x646a64,
    ring2Emissive: 0x3a403a,
    ring3: 0xa9b8a4,
    nodes: [0x465c47, 0x646a64, 0x2f6f44, 0x8a8e89],
    dust: 0x465c47,
    dustOpacity: 0.34,
  },
}

/**
 * Interactive Three.js 3D Intelligence Core for the Placement Quest hero.
 * Dynamically adapts materials, lighting, and fallback SVG to the active global theme
 * without rebuilding the WebGL context.
 */
const IntelligenceCore3D: React.FC<IntelligenceCore3DProps> = ({ className = '' }) => {
  const { theme } = useTheme()
  const containerRef = useRef<HTMLDivElement>(null)
  const [webglFailed, setWebglFailed] = useState(false)

  // Live refs so theme toggles update Three.js scene instantly without flicker
  const themeRefs = useRef<{
    ambient: THREE.AmbientLight
    keyLight: THREE.DirectionalLight
    rimA: THREE.PointLight
    rimB: THREE.PointLight
    coreMat: THREE.MeshStandardMaterial
    wireMat: THREE.MeshBasicMaterial
    spikeMat: THREE.MeshStandardMaterial
    ring1Mat: THREE.MeshPhysicalMaterial
    ring2Mat: THREE.MeshPhysicalMaterial
    ring3Mat: THREE.MeshBasicMaterial
    nodeMats: THREE.MeshStandardMaterial[]
    dustMat: THREE.PointsMaterial
  } | null>(null)

  useEffect(() => {
    const refs = themeRefs.current
    if (!refs) return
    const p = PALETTES[theme]
    refs.ambient.color.setHex(p.ambient)
    refs.ambient.intensity = p.ambientInt
    refs.keyLight.color.setHex(p.key)
    refs.keyLight.intensity = p.keyInt
    refs.rimA.color.setHex(p.rimA)
    refs.rimA.intensity = p.rimAInt
    refs.rimB.color.setHex(p.rimB)
    refs.rimB.intensity = p.rimBInt
    refs.coreMat.color.setHex(p.core)
    refs.coreMat.emissive.setHex(p.coreEmissive)
    refs.coreMat.emissiveIntensity = p.coreEmissiveInt
    refs.wireMat.color.setHex(p.wire)
    refs.wireMat.opacity = p.wireOpacity
    refs.spikeMat.color.setHex(p.spike)
    refs.spikeMat.emissive.setHex(p.spikeEmissive)
    refs.ring1Mat.color.setHex(p.ring1)
    refs.ring1Mat.emissive.setHex(p.ring1Emissive)
    refs.ring2Mat.color.setHex(p.ring2)
    refs.ring2Mat.emissive.setHex(p.ring2Emissive)
    refs.ring3Mat.color.setHex(p.ring3)
    refs.nodeMats.forEach((m, i) => {
      const c = p.nodes[i % p.nodes.length]
      m.color.setHex(c)
      m.emissive.setHex(c)
    })
    refs.dustMat.color.setHex(p.dust)
    refs.dustMat.opacity = p.dustOpacity
  }, [theme])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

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

    const p = PALETTES[theme]
    const width = Math.max(240, container.clientWidth)
    const height = Math.max(240, container.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2))
    renderer.setSize(width, height)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.12
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100)
    camera.position.set(0, 0.4, 7.2)

    const ambient = new THREE.AmbientLight(p.ambient, p.ambientInt)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(p.key, p.keyInt)
    keyLight.position.set(5, 6, 5)
    scene.add(keyLight)

    const rimA = new THREE.PointLight(p.rimA, p.rimAInt, 18)
    rimA.position.set(-4, 2.2, 3.5)
    scene.add(rimA)

    const rimB = new THREE.PointLight(p.rimB, p.rimBInt, 18)
    rimB.position.set(4, -2.2, 3)
    scene.add(rimB)

    const root = new THREE.Group()
    scene.add(root)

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

    // Central brushed metallic compass core
    const coreGeo = track(new THREE.OctahedronGeometry(1.05, 0))
    const coreMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: p.core,
        metalness: 0.82,
        roughness: 0.24,
        emissive: p.coreEmissive,
        emissiveIntensity: p.coreEmissiveInt,
      })
    )
    const core = new THREE.Mesh(coreGeo, coreMat)
    core.scale.set(0.85, 1.25, 0.85)
    root.add(core)

    // Wireframe shell
    const wireGeo = track(new THREE.IcosahedronGeometry(1.42, isMobile ? 0 : 1))
    const wireMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: p.wire,
        wireframe: true,
        transparent: true,
        opacity: p.wireOpacity,
      })
    )
    const wireShell = new THREE.Mesh(wireGeo, wireMat)
    root.add(wireShell)

    // Four compass spikes
    const spikeGeo = track(new THREE.ConeGeometry(0.14, 0.72, 4))
    const spikeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: p.spike,
        metalness: 0.78,
        roughness: 0.2,
        emissive: p.spikeEmissive,
        emissiveIntensity: 0.35,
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

    // Glass orbital rings
    const segs = isMobile ? 48 : 80
    const ring1Mat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: p.ring1,
        metalness: 0.25,
        roughness: 0.14,
        transmission: 0.32,
        transparent: true,
        opacity: 0.8,
        emissive: p.ring1Emissive,
        emissiveIntensity: 0.22,
      })
    )
    const ring1 = new THREE.Mesh(track(new THREE.TorusGeometry(2.05, 0.032, 16, segs)), ring1Mat)
    ring1.rotation.x = Math.PI / 2.6
    ring1.rotation.y = 0.25
    root.add(ring1)

    const ring2Mat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: p.ring2,
        metalness: 0.22,
        roughness: 0.12,
        transparent: true,
        opacity: 0.65,
        emissive: p.ring2Emissive,
        emissiveIntensity: 0.2,
      })
    )
    const ring2 = new THREE.Mesh(track(new THREE.TorusGeometry(2.45, 0.024, 16, segs)), ring2Mat)
    ring2.rotation.x = -Math.PI / 3.1
    ring2.rotation.z = 0.4
    root.add(ring2)

    const ring3Mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: p.ring3,
        transparent: true,
        opacity: 0.45,
      })
    )
    const ring3 = new THREE.Mesh(track(new THREE.TorusGeometry(1.65, 0.015, 12, segs)), ring3Mat)
    ring3.rotation.y = Math.PI / 2.4
    root.add(ring3)

    // Floating geometric nodes (Aptitude, Coding, Verbal, Core CS)
    const nodeSpecs = [
      { geo: new THREE.BoxGeometry(0.32, 0.32, 0.32), radius: 2.35, speed: 0.55, phase: 0, yAmp: 0.35 },
      { geo: new THREE.OctahedronGeometry(0.24, 0), radius: 2.15, speed: -0.45, phase: 1.7, yAmp: 0.42 },
      { geo: new THREE.TetrahedronGeometry(0.26, 0), radius: 2.55, speed: 0.38, phase: 3.3, yAmp: 0.3 },
      { geo: new THREE.DodecahedronGeometry(0.22, 0), radius: 1.95, speed: -0.5, phase: 4.8, yAmp: 0.48 },
    ]
    const nodeMats: THREE.MeshStandardMaterial[] = []
    const nodes = nodeSpecs.map((spec, idx) => {
      const c = p.nodes[idx % p.nodes.length]
      const mat = trackMat(
        new THREE.MeshStandardMaterial({
          color: c,
          metalness: 0.55,
          roughness: 0.25,
          emissive: c,
          emissiveIntensity: 0.22,
        })
      )
      nodeMats.push(mat)
      const mesh = new THREE.Mesh(track(spec.geo), mat)
      root.add(mesh)
      return { mesh, ...spec }
    })

    // Subtle ambient particles
    const particleCount = isMobile ? 40 : 80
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
    const dustMat = trackMat(
      new THREE.PointsMaterial({
        color: p.dust,
        size: isMobile ? 0.035 : 0.04,
        transparent: true,
        opacity: p.dustOpacity,
      })
    )
    const dust = new THREE.Points(pGeo, dustMat)
    root.add(dust)

    themeRefs.current = {
      ambient,
      keyLight,
      rimA,
      rimB,
      coreMat,
      wireMat,
      spikeMat,
      ring1Mat,
      ring2Mat,
      ring3Mat,
      nodeMats,
      dustMat,
    }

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

    const onResize = () => {
      const w = Math.max(240, container.clientWidth)
      const h = Math.max(240, container.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    const resizeObserver = new ResizeObserver(onResize)
    resizeObserver.observe(container)

    let inView = true
    let tabVisible = !document.hidden
    let rafId = 0
    const clock = new THREE.Clock()

    const renderFrame = (elapsed: number) => {
      core.rotation.y = elapsed * 0.3
      core.rotation.x = Math.sin(elapsed * 0.24) * 0.12
      wireShell.rotation.y = -elapsed * 0.14
      wireShell.rotation.x = elapsed * 0.1
      ring1.rotation.z = elapsed * 0.2
      ring2.rotation.y = -elapsed * 0.16
      ring3.rotation.x = elapsed * 0.14
      dust.rotation.y = elapsed * 0.035

      for (const n of nodes) {
        const a = elapsed * n.speed + n.phase
        n.mesh.position.set(
          Math.cos(a) * n.radius,
          Math.sin(elapsed * 0.85 + n.phase) * n.yAmp,
          Math.sin(a) * (n.radius * 0.72)
        )
        n.mesh.rotation.x = elapsed * 0.65 + n.phase
        n.mesh.rotation.y = elapsed * 0.45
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
      themeRefs.current = null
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (webglFailed) {
    return (
      <div className={`relative flex items-center justify-center ${className}`} aria-hidden="true">
        <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-brand/40 rotate-12" />
          <div className="absolute inset-5 rounded-full border border-line -rotate-12" />
          <div className="w-24 h-24 rotate-45 rounded-xl bg-brand/90 shadow-elevated" />
        </div>
      </div>
    )
  }

  return <div ref={containerRef} aria-hidden="true" className={`relative w-full h-full select-none ${className}`} />
}

export default IntelligenceCore3D
