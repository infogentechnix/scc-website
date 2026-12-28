'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

export type StripPhoto = { id: string | number; src: string; ratio: number; position: string }

const SPEED = 38 // pixels a second
const REST = 2000 // how long the strip waits after someone swipes or scrolls it

/** A row of photos that drifts sideways, can be swiped, and opens the gallery when clicked. */
export function GalleryStrip({ photos }: { photos: StripPhoto[] }) {
  const scroller = useRef<HTMLDivElement>(null)
  const second = useRef<HTMLSpanElement>(null)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const el = scroller.current
    if (!el || paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    let last = 0
    let pos = el.scrollLeft
    let restUntil = 0
    let hover = false
    let visible = false

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      const dt = Math.min(now - last, 100)
      last = now
      if (hover || now < restUntil) return
      // Someone moved it by hand: carry on from where they left it.
      if (Math.abs(el.scrollLeft - pos) > 2) pos = el.scrollLeft
      pos += (SPEED * dt) / 1000
      const loop = second.current!.offsetLeft - (el.firstElementChild!.firstElementChild as HTMLElement).offsetLeft
      if (pos >= loop) pos -= loop
      el.scrollLeft = pos
    }
    const rest = () => {
      restUntil = performance.now() + REST
    }
    const enter = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') hover = true
    }
    const leave = () => {
      hover = false
    }
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting === visible) return
      visible = entry.isIntersecting
      cancelAnimationFrame(frame)
      if (visible) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    })
    seen.observe(el)
    el.addEventListener('pointerenter', enter)
    el.addEventListener('pointerleave', leave)
    el.addEventListener('wheel', rest, { passive: true })
    el.addEventListener('touchstart', rest, { passive: true })
    el.addEventListener('touchmove', rest, { passive: true })
    el.addEventListener('touchend', rest, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      seen.disconnect()
      el.removeEventListener('pointerenter', enter)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('wheel', rest)
      el.removeEventListener('touchstart', rest)
      el.removeEventListener('touchmove', rest)
      el.removeEventListener('touchend', rest)
    }
  }, [paused])

  // Enough photos to fill a wide screen, then the same again so the loop has no visible join.
  const row = Array.from({ length: Math.ceil(8 / photos.length) }, () => photos).flat()
  return (
    <div className="strip">
      <div className="strip-scroll" ref={scroller}>
        <Link className="strip-row" href="/our-gallery" aria-label="Open our photo gallery" draggable={false}>
          {[...row, ...row].map((p, i) => (
            <span className="frame" key={i} ref={i === row.length ? second : undefined} style={{ aspectRatio: p.ratio }}>
              <img src={p.src} alt="" loading="lazy" draggable={false} style={{ objectPosition: p.position }} />
            </span>
          ))}
        </Link>
      </div>
      <button type="button" className="strip-pause" onClick={() => setPaused(!paused)}>
        {paused ? 'Play photos' : 'Pause photos'}
      </button>
    </div>
  )
}
