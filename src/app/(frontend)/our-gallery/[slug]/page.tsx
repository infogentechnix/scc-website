import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PhotoGrid } from '@/components/Gallery'
import { getClient } from '@/lib/payload'
import { asMedia, formatDate, mediaUrl } from '@/lib/media'

export const revalidate = 300
type Props = { params: Promise<{ slug: string }> }

const getAlbum = async (slug: string) => {
  const payload = await getClient()
  const { docs } = await payload.find({ collection: 'gallery-albums', where: { slug: { equals: slug }, hidden: { not_equals: true } }, limit: 1, depth: 1 })
  return docs[0] || null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = await getAlbum((await params).slug)
  return a ? { title: `${a.title} · Gallery`, description: a.description || undefined, alternates: { canonical: `/our-gallery/${a.slug}` } } : {}
}

export default async function AlbumPage({ params }: Props) {
  const album = await getAlbum((await params).slug)
  if (!album) notFound()
  const photos = (album.photos || [])
    .map(asMedia)
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .map((m) => ({ thumb: mediaUrl(m, 'thumb')!, full: mediaUrl(m, 'large')!, alt: m.alt, caption: m.caption }))
  return (
    <>
      <section className="page-banner">
        <div className="wrap">
          <div className="tag">
            <Link href="/our-gallery">Our gallery</Link> · {formatDate(album.date)}
          </div>
          <h1>{album.title}</h1>
          {album.description && <p className="lead">{album.description}</p>}
          {album.externalUrl && (
            <p>
              <a href={album.externalUrl} target="_blank" rel="noreferrer">
                See the original post
              </a>
            </p>
          )}
        </div>
      </section>
      <section>
        <div className="wrap">
          <PhotoGrid photos={photos} />
        </div>
      </section>
    </>
  )
}
