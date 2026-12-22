/** The site's public address, without a trailing slash. */
export const siteUrl = (process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000').replace(/\/+$/, '')

/**
 * True while the site only lives on a temporary address (*.vercel.app, localhost).
 * Search engines are then asked to stay away, so the test address never
 * competes with sccnsw.org.au in search results.
 */
export const isStagingAddress = /(\.vercel\.app|localhost|127\.0\.0\.1)(:\d+)?$/.test(new URL(siteUrl).host)
