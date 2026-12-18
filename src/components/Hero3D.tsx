'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/**
 * The home page's 3D scene: the SCC logo as a slowly turning coin, the Southern Cross
 * above it, and a moving sea of dots in the logo's colours with ochre and sand dot-work.
 */
export function Hero3DScene({ logoUrl }: { logoUrl: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    } catch {
      return // no WebGL: the gradient background still shows
    }
    const T = THREE
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    const scene = new T.Scene()
    scene.fog = new T.FogExp2(0x011640, 0.045)
    const cam = new T.PerspectiveCamera(55, 1, 0.1, 200)
    cam.position.set(0, 2.2, 9)

    const dot = (() => {
      const c = document.createElement('canvas')
      c.width = c.height = 64
      const g = c.getContext('2d')!
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
      r.addColorStop(0, '#fff')
      r.addColorStop(0.45, 'rgba(255,255,255,.9)')
      r.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = r
      g.fillRect(0, 0, 64, 64)
      return new T.CanvasTexture(c)
    })()

    // Sea of dots
    const W = 150, D = 90, N = W * D
    const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), base: number[] = []
    const palette = [0x3ad9b8, 0x86ecbf, 0xf0954a, 0xd0703a, 0xe6b873].map((c) => new T.Color(c))
    for (let i = 0; i < N; i++) {
      const x = ((i % W) - W / 2) * 0.32, z = -Math.floor(i / W) * 0.32 + 4
      pos[i * 3] = x
      pos[i * 3 + 2] = z
      base.push(x, z)
      const r = Math.random()
      const c = r < 0.05 ? palette[2] : r < 0.09 ? palette[3] : r < 0.13 ? palette[4] : r < 0.56 ? palette[0] : palette[1]
      col[i * 3] = c.r
      col[i * 3 + 1] = c.g
      col[i * 3 + 2] = c.b
    }
    const sg = new T.BufferGeometry()
    sg.setAttribute('position', new T.BufferAttribute(pos, 3))
    sg.setAttribute('color', new T.BufferAttribute(col, 3))
    const sea = new T.Points(
      sg,
      new T.PointsMaterial({ size: 0.11, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending }),
    )
    sea.position.y = -2.4
    scene.add(sea)

    // Distant stars
    const sp = new Float32Array(1500 * 3)
    for (let i = 0; i < 1500; i++) {
      sp[i * 3] = (Math.random() - 0.5) * 120
      sp[i * 3 + 1] = Math.random() * 40 + 2
      sp[i * 3 + 2] = -Math.random() * 60 - 10
    }
    const stg = new T.BufferGeometry()
    stg.setAttribute('position', new T.BufferAttribute(sp, 3))
    scene.add(new T.Points(stg, new T.PointsMaterial({ size: 0.18, map: dot, color: 0xcfe9ff, transparent: true, depthWrite: false, opacity: 0.8 })))

    // Southern Cross
    const sc = new T.Group()
    const cross: [number, number][] = [[0, -2.2], [-0.2, 2.1], [-1.5, 0.3], [1.3, 0.7], [0.75, -0.4]]
    cross.forEach(([x, y], i) => {
      const s = new T.Sprite(new T.SpriteMaterial({ map: dot, color: i === 4 ? 0xf0954a : 0x86ecbf, transparent: true, depthWrite: false, blending: T.AdditiveBlending }))
      s.position.set(x, y, 0)
      s.scale.setScalar(i === 4 ? 0.5 : 0.9 - i * 0.06)
      sc.add(s)
    })
    const lm = new T.LineBasicMaterial({ color: 0xf0954a, transparent: true, opacity: 0.45 })
    const line = (a: [number, number], b: [number, number]) =>
      new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(a[0], a[1], 0), new T.Vector3(b[0], b[1], 0)]), lm)
    sc.add(line(cross[0], cross[1]), line(cross[2], cross[3]))
    scene.add(sc)

    // Logo coin
    const coin = new T.Group()
    const rings: THREE.Points[] = []
    const tex = new T.TextureLoader().load(logoUrl, () => draw(0))
    tex.anisotropy = 4
    tex.colorSpace = T.SRGBColorSpace
    const face = new T.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.2 })
    const edge = new T.MeshStandardMaterial({ color: 0x86ecbf, roughness: 0.3, metalness: 0.6, emissive: 0x0b3b3a })
    const cyl = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 0.16, 96, 1, false), edge)
    cyl.rotation.x = Math.PI / 2
    const fg = new T.CircleGeometry(1.6, 96)
    const f1 = new T.Mesh(fg, face), f2 = new T.Mesh(fg, face)
    f1.position.z = 0.081
    f2.position.z = -0.081
    f2.rotation.y = Math.PI
    coin.add(cyl, f1, f2)
    const halo = new T.Mesh(new T.RingGeometry(1.85, 1.9, 128), new T.MeshBasicMaterial({ color: 0x3ad9b8, transparent: true, opacity: 0.5, side: T.DoubleSide }))
    const halo2 = new T.Mesh(new T.RingGeometry(2.15, 2.17, 128), new T.MeshBasicMaterial({ color: 0xf0954a, transparent: true, opacity: 0.35, side: T.DoubleSide }))
    coin.add(halo, halo2)
    ;([[2.55, 64, 0xe6b873, 0.07, 0.1], [2.85, 80, 0xd0703a, 0.06, -0.08]] as const).forEach(([R, n, cl, sz, spin]) => {
      const a = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2
        a[i * 3] = Math.cos(t) * R
        a[i * 3 + 1] = Math.sin(t) * R
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.BufferAttribute(a, 3))
      const ring = new T.Points(g, new T.PointsMaterial({ size: sz * 2.2, map: dot, color: cl, transparent: true, depthWrite: false }))
      ring.userData.spin = spin
      coin.add(ring)
      rings.push(ring)
    })
    scene.add(coin)
    scene.add(new T.AmbientLight(0x9fd9ff, 2.2))
    const kl = new T.PointLight(0x86ecbf, 40, 30, 1.5)
    kl.position.set(-4, 4, 6)
    scene.add(kl)
    const rl = new T.PointLight(0xf0954a, 30, 30, 1.5)
    rl.position.set(5, -1, 4)
    scene.add(rl)

    let mx = 0, my = 0, sy = 0
    const onMove = (e: PointerEvent) => {
      mx = e.clientX / window.innerWidth - 0.5
      my = e.clientY / window.innerHeight - 0.5
    }
    const onScroll = () => {
      sy = Math.min(window.scrollY / window.innerHeight, 1)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('scroll', onScroll, { passive: true })

    let baseY = 0.5
    const layout = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight
      renderer.setSize(w, h, false)
      cam.aspect = w / h
      cam.updateProjectionMatrix()
      const narrow = w < 700
      baseY = narrow ? 3 : 0.5
      coin.position.set(narrow ? 0 : 3.4, baseY, 0)
      coin.scale.setScalar(narrow ? 0.55 : 1)
      sc.position.set(narrow ? -2.5 : 1, narrow ? 6.5 : 4.3, -8)
    }
    const ro = new ResizeObserver(layout)
    ro.observe(canvas)
    layout()

    function draw(t: number) {
      const s = t * 0.001, p = sg.attributes.position.array as Float32Array
      for (let i = 0; i < N; i++) {
        const x = base[i * 2], z = base[i * 2 + 1]
        p[i * 3 + 1] = Math.sin(x * 0.35 + s) * 0.35 + Math.cos(z * 0.4 + s * 0.8) * 0.3 + Math.sin((x + z) * 0.15 + s * 0.5) * 0.4
      }
      sg.attributes.position.needsUpdate = true
      coin.rotation.y = Math.sin(s * 0.5) * 0.35 + mx * 0.6
      coin.rotation.x = my * 0.3
      coin.position.y = baseY + Math.sin(s * 1.2) * 0.08
      halo.rotation.z = s * 0.2
      halo2.rotation.z = -s * 0.12
      rings.forEach((r) => (r.rotation.z = s * r.userData.spin))
      sc.rotation.z = Math.sin(s * 0.2) * 0.05
      cam.position.x += (mx * 1.2 - cam.position.x) * 0.04
      cam.position.y += (2.2 - my * 0.6 + sy * 1.5 - cam.position.y) * 0.04
      cam.lookAt(0, 0.4 - sy, 0)
      renderer.render(scene, cam)
    }

    const rm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0, visible = true
    const loop = (t: number) => {
      draw(t)
      raf = requestAnimationFrame(loop)
    }
    const tick = () => {
      cancelAnimationFrame(raf)
      if (rm.matches || !visible) draw(4000)
      else raf = requestAnimationFrame(loop)
    }
    const io = new IntersectionObserver((e) => {
      visible = e[0].isIntersecting
      tick()
    })
    io.observe(canvas)
    rm.addEventListener('change', tick)
    tick()

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      rm.removeEventListener('change', tick)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', onScroll)
      renderer.dispose()
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose?.()
      })
    }
  }, [logoUrl])

  return <canvas ref={ref} className="hero-gl" aria-hidden="true" />
}
