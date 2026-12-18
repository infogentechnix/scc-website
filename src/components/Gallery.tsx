'use client'

import { useCallback, useEffect, useState } from 'react'
import { Icon } from './Icon'

export type Photo = { thumb: string; full: string; alt: string; caption?: string | null }

/** A grid of photos that open full size, with arrow keys and swipe-free Previous/Next buttons. */
export function PhotoGrid({ photos }: { photos: Photo[] }) {
  const [i, setI] = useState<number | null>(null)
  const close = useCallback(() => setI(null), [])
  const step = useCallback((d: number) => setI((v) => (v === null ? v : (v + d + photos.length) % photos.length)), [photos.length])

  useEffect(() => {
    if (i === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [i, close, step])

  const cur = i === null ? null : photos[i]
  return (
    <>
      <div className="photo-grid">
        {photos.map((p, n) => (
          <button key={p.full + n} type="button" onClick={() => setI(n)} aria-label={`Open photo ${n + 1}: ${p.alt}`}>
            <img src={p.thumb} alt={p.alt} loading="lazy" />
          </button>
        ))}
      </div>
      {cur && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={close}>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={cur.full} alt={cur.alt} />
            <figcaption>
              {cur.caption || cur.alt}
              <span>
                {i! + 1} / {photos.length}
              </span>
            </figcaption>
          </figure>
          <button type="button" className="lb-btn lb-close" onClick={close} aria-label="Close">
            <Icon name="close" />
          </button>
          {photos.length > 1 && (
            <>
              <button type="button" className="lb-btn lb-prev" onClick={(e) => (e.stopPropagation(), step(-1))} aria-label="Previous photo">
                <Icon name="arrow" />
              </button>
              <button type="button" className="lb-btn lb-next" onClick={(e) => (e.stopPropagation(), step(1))} aria-label="Next photo">
                <Icon name="arrow" />
              </button>
            </>
          )}
        </div>
      )}
    </>
  )
}
