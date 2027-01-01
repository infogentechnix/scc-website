import { createHmac } from 'crypto'
import type { Payload } from 'payload'

const HOUR = 60 * 60 * 1000
const PER_HOUR = 10 // forms from one address, so a family or an office can still send a few each

/** A keyed hash of the visitor's address. Vercel sets x-forwarded-for itself, so a visitor cannot choose it. */
export function visitorId(forwardedFor: string | null, secret: string) {
  const ip = forwardedFor?.split(',')[0].trim() || 'unknown'
  // One home or phone has a whole IPv6 /64, so its first four groups count as one visitor.
  const net = ip.includes(':') && !ip.includes('.') ? ip.split(':').slice(0, 4).join(':') : ip
  return createHmac('sha256', secret).update(net).digest('hex').slice(0, 32)
}

/**
 * True when this visitor has sent too many forms in the last hour. The mark is saved before counting,
 * so forms sent at the same moment cannot all slip through. A refused form leaves no mark.
 */
export async function tooManyForms(payload: Payload, visitor: string) {
  const since = new Date(Date.now() - HOUR).toISOString()
  const collection = 'form-attempts'
  await payload.delete({ collection, overrideAccess: true, where: { createdAt: { less_than: since } } })
  const mark = await payload.create({ collection, overrideAccess: true, data: { visitor } })
  const { totalDocs } = await payload.count({ collection, overrideAccess: true, where: { visitor: { equals: visitor } } })
  if (totalDocs <= PER_HOUR) return false
  await payload.delete({ collection, overrideAccess: true, id: mark.id })
  return true
}
