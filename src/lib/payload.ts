import 'server-only'
import { cache } from 'react'
import { draftMode } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'

export const getClient = cache(async () => getPayload({ config }))

export const isDraft = async () => {
  try {
    return (await draftMode()).isEnabled
  } catch {
    return false
  }
}

export const getSettings = cache(async () => {
  const payload = await getClient()
  return payload.findGlobal({ slug: 'site-settings', depth: 1 })
})

export const getPageBySlug = cache(async (slug: string) => {
  const payload = await getClient()
  const draft = await isDraft()
  const res = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
    draft,
    overrideAccess: draft,
  })
  return res.docs[0] || null
})

export const getPostBySlug = cache(async (slug: string) => {
  const payload = await getClient()
  const draft = await isDraft()
  const res = await payload.find({
    collection: 'posts',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
    draft,
    overrideAccess: draft,
  })
  return res.docs[0] || null
})
