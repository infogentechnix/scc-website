import type { Media } from '@/payload-types'

export type MaybeMedia = Media | number | string | null | undefined

export const asMedia = (m: MaybeMedia): Media | null => (m && typeof m === 'object' ? m : null)

/** The best URL for a picture at roughly this width. */
export const mediaUrl = (m: MaybeMedia, size: 'thumb' | 'card' | 'large' | 'original' = 'card') => {
  const media = asMedia(m)
  if (!media) return null
  if (size !== 'original') {
    const s = media.sizes?.[size]
    if (s?.url) return s.url
  }
  return media.url || null
}

export const formatDate = (iso?: string | null, withTime = false) => {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleString('en-AU', {
    timeZone: 'Australia/Sydney',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  })
}
