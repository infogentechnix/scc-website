import { draftMode, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'

/** Signed-in editors open /api/preview?path=/about-us to see unpublished changes. */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const path = url.searchParams.get('path') || '/'
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) return new Response('Please sign in to the admin first.', { status: 401 })
  ;(await draftMode()).enable()
  // Only pages on this site. Browsers treat "/\\", "//" and "/.//" as the start of another site's address.
  const target = new URL(path, url.origin)
  const onSite = path.startsWith('/') && target.origin === url.origin && !target.pathname.startsWith('//')
  redirect(onSite ? target.pathname + target.search : '/')
}
