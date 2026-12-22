import type { MetadataRoute } from 'next'
import { getClient } from '@/lib/payload'
import { siteUrl } from '@/lib/site'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getClient()
  // overrideAccess: false keeps drafts and hidden albums out, as visitors see them.
  const opts = { limit: 1000, depth: 0, overrideAccess: false, pagination: false } as const
  const [pages, posts, events, albums] = await Promise.all([
    payload.find({ collection: 'pages', ...opts }),
    payload.find({ collection: 'posts', ...opts }),
    payload.find({ collection: 'events', ...opts }),
    payload.find({ collection: 'gallery-albums', where: { hidden: { not_equals: true } }, ...opts }),
  ])
  const entry = (path: string, updatedAt?: string | null, priority = 0.6): MetadataRoute.Sitemap[number] => ({
    url: `${siteUrl}${path}`,
    lastModified: updatedAt ? new Date(updatedAt) : undefined,
    priority,
  })
  return [
    ...pages.docs.map((p) => (p.slug === 'home' ? entry('/', p.updatedAt, 1) : entry(`/${p.slug}`, p.updatedAt, 0.8))),
    ...posts.docs.map((p) => entry(`/${p.slug}`, p.updatedAt)),
    ...events.docs.map((e) => entry(`/event/${e.slug}`, e.updatedAt)),
    ...albums.docs.map((a) => entry(`/our-gallery/${a.slug}`, a.updatedAt, 0.5)),
  ]
}
