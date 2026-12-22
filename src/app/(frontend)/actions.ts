'use server'

import { randomUUID } from 'crypto'
import { headers } from 'next/headers'
import { getClient, getSettings } from '@/lib/payload'

export type FormState = { ok: boolean; message: string } | null

const MAX_FILE = 5 * 1024 * 1024
const str = (fd: FormData, k: string, max = 500) => String(fd.get(k) ?? '').trim().slice(0, max)
const all = (fd: FormData, k: string) => fd.getAll(k).map((v) => String(v).slice(0, 80)).slice(0, 30)
const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)

async function saveReceipt(fd: FormData, who: string) {
  const file = fd.get('receipt')
  if (!(file instanceof File) || file.size === 0) return undefined
  if (file.size > MAX_FILE) throw new Error('The receipt file is larger than 5 MB.')
  if (!/^(image\/|application\/pdf)/.test(file.type)) throw new Error('The receipt must be a picture or a PDF.')
  const payload = await getClient()
  const doc = await payload.create({
    collection: 'receipts',
    overrideAccess: true,
    data: { uploadedBy: who },
    file: {
      data: Buffer.from(await file.arrayBuffer()),
      mimetype: file.type,
      // Photo storage serves files from public links, so a receipt gets a random,
      // unguessable name instead of the sender's own file name.
      name: `receipt-${randomUUID()}${extensionFor(file)}`,
      size: file.size,
    },
  })
  return doc.id
}

async function notify(subject: string, lines: string[]) {
  try {
    const settings = await getSettings()
    if (!settings.notifyEmail) return
    const payload = await getClient()
    await payload.sendEmail({ to: settings.notifyEmail, subject, text: lines.join('\n') })
  } catch (e) {
    console.error('Could not send the notification email', e)
  }
}

const extensionFor = (file: File) => {
  if (file.type === 'application/pdf') return '.pdf'
  const ext = /\.(jpe?g|png|gif|webp|heic|heif)$/i.exec(file.name)?.[1]
  return ext ? `.${ext.toLowerCase()}` : ''
}

/**
 * Cloudflare Turnstile check. It only runs once TURNSTILE_SECRET_KEY and
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY are set in Vercel; until then the hidden field below is the only check.
 */
async function passesTurnstile(fd: FormData) {
  const secret = process.env.TURNSTILE_SECRET_KEY
  if (!secret) return true
  const token = str(fd, 'cf-turnstile-response', 4000)
  if (!token) return false
  try {
    const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim()
    const body = new URLSearchParams({ secret, response: token, ...(ip ? { remoteip: ip } : {}) })
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body })
    const data = (await res.json()) as { success?: boolean }
    return Boolean(data.success)
  } catch (e) {
    console.error('Turnstile check failed', e)
    return false
  }
}

const isSpam = (fd: FormData) => str(fd, 'website') !== '' // hidden field people never fill in
const notHuman: FormState = { ok: false, message: 'Please complete the "verify you are human" check and try again.' }

export async function submitContact(_: FormState, fd: FormData): Promise<FormState> {
  if (isSpam(fd)) return { ok: true, message: 'Thank you, your message has been sent.' }
  if (!(await passesTurnstile(fd))) return notHuman
  const name = str(fd, 'name', 120), email = str(fd, 'email', 200), message = str(fd, 'message', 5000)
  if (!name || !validEmail(email) || !message) return { ok: false, message: 'Please fill in your name, a valid email and a message.' }
  const payload = await getClient()
  await payload.create({
    collection: 'contact-messages',
    overrideAccess: true,
    data: { name, email, phone: str(fd, 'phone', 40), subject: str(fd, 'subject', 200), message },
  })
  await notify(`New website message from ${name}`, [`From: ${name} <${email}>`, '', message])
  return { ok: true, message: 'Thank you, your message has been sent. We will be in touch soon.' }
}

export async function submitDonation(_: FormState, fd: FormData): Promise<FormState> {
  if (isSpam(fd)) return { ok: true, message: 'Thank you for your donation.' }
  if (!(await passesTurnstile(fd))) return notHuman
  const name = str(fd, 'name', 120), email = str(fd, 'email', 200)
  if (!name || !validEmail(email)) return { ok: false, message: 'Please fill in your name and a valid email.' }
  try {
    const receipt = await saveReceipt(fd, `${name} <${email}>`)
    const payload = await getClient()
    await payload.create({
      collection: 'donations',
      overrideAccess: true,
      data: { name, email, phone: str(fd, 'phone', 40), amount: str(fd, 'amount', 40), message: str(fd, 'message', 2000), receipt },
    })
    await notify(`New donation receipt from ${name}`, [`From: ${name} <${email}>`, `Amount: ${str(fd, 'amount', 40)}`])
    return { ok: true, message: 'Thank you for your donation. We have received your details.' }
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'Something went wrong. Please try again.' }
  }
}

export async function submitMembership(_: FormState, fd: FormData): Promise<FormState> {
  if (isSpam(fd)) return { ok: true, message: 'Thank you, your application has been received.' }
  if (!(await passesTurnstile(fd))) return notHuman
  const fullName = str(fd, 'fullName', 160), email = str(fd, 'email', 200)
  if (!fullName || !validEmail(email)) return { ok: false, message: 'Please fill in your full name and a valid email.' }
  try {
    const receipt = await saveReceipt(fd, `${fullName} <${email}>`)
    const payload = await getClient()
    await payload.create({
      collection: 'membership-applications',
      overrideAccess: true,
      data: {
        applicationType: str(fd, 'applicationType', 40),
        title: str(fd, 'title', 10),
        fullName,
        address1: str(fd, 'address1', 200),
        address2: str(fd, 'address2', 200),
        townCity: str(fd, 'townCity', 100),
        postcode: str(fd, 'postcode', 10),
        primaryPhone: str(fd, 'primaryPhone', 40),
        workPhone: str(fd, 'workPhone', 40),
        mobilePhone: str(fd, 'mobilePhone', 40),
        email,
        membershipLevel: str(fd, 'membershipLevel', 40),
        receipt,
        background: str(fd, 'background', 60),
        countryOfOrigin: str(fd, 'countryOfOrigin', 100),
        firstLanguage: str(fd, 'firstLanguage', 100),
        affiliations: str(fd, 'affiliations', 300),
        job: str(fd, 'job', 200),
        interests: all(fd, 'interests'),
        contributions: all(fd, 'contributions'),
        photoPermission: str(fd, 'photoPermission', 200),
      },
    })
    await notify(`New membership application from ${fullName}`, [`From: ${fullName} <${email}>`, `Level: ${str(fd, 'membershipLevel', 40)}`])
    return { ok: true, message: 'Thank you, your membership application has been received. We will contact you soon.' }
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : 'Something went wrong. Please try again.' }
  }
}
