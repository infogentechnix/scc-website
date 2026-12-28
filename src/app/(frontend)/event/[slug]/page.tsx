import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { PageBanner } from '@/components/PageBanner'
import { getClient, isDraft } from '@/lib/payload'
import { formatDate, mediaUrl } from '@/lib/media'

export const revalidate = 300
type Props = { params: Promise<{ slug: string }> }

const getEvent = async (slug: string) => {
  const payload = await getClient()
  const draft = await isDraft()
  const { docs } = await payload.find({ collection: 'events', where: { slug: { equals: slug } }, limit: 1, depth: 1, draft, overrideAccess: draft })
  return docs[0] || null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await getEvent((await params).slug)
  return e ? { title: e.title, description: e.summary || undefined } : {}
}

export default async function EventPage({ params }: Props) {
  const e = await getEvent((await params).slug)
  if (!e) notFound()
  return (
    <article>
      <PageBanner
        above={<Link href="/event">Events</Link>}
        heading={e.title}
        intro={[formatDate(e.startDate, true) + (e.endDate ? ` to ${formatDate(e.endDate, true)}` : ''), e.location].filter(Boolean).join(', ')}
      >
        {e.registrationUrl && (
          <div className="row">
            <a className="btn solid" href={e.registrationUrl} target="_blank" rel="noreferrer">
              Book your place
            </a>
          </div>
        )}
      </PageBanner>
      <section className="panel">
        <div className="reading">
          {mediaUrl(e.image, 'large') && <img className="feature-img" src={mediaUrl(e.image, 'large')!} alt="" />}
          {e.description ? <RichText data={e.description} className="prose" /> : e.summary && <p>{e.summary}</p>}
        </div>
      </section>
    </article>
  )
}
