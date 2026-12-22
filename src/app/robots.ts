import type { MetadataRoute } from 'next'
import { isStagingAddress, siteUrl } from '@/lib/site'

export default function robots(): MetadataRoute.Robots {
  if (isStagingAddress) return { rules: { userAgent: '*', disallow: '/' } }
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  }
}
