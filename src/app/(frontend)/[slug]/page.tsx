import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { PageBanner } from '@/components/PageBanner'
import { PageView } from '@/components/PageView'
import { getPageBySlug, getPostBySlug } from '@/lib/payload'
import { formatDate, mediaUrl } from '@/lib/media'

export const revalidate = 300

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = await getPageBySlug(slug)
  if (page) return { title: page.meta?.title || page.title, description: page.meta?.description || page.header?.intro || undefined }
  const post = await getPostBySlug(slug)
  if (post) return { title: post.title, description: post.excerpt || undefined }
  return {}
}

export default async function SlugPage({ params }: Props) {
  const { slug } = await params
  if (slug === 'home') permanentRedirect('/')
  const page = await getPageBySlug(slug)
  if (page) return <PageView page={page} />

  // News posts keep the old site's addresses, such as /imagine-every-girl-had-an-education/
  const post = await getPostBySlug(slug)
  if (!post) notFound()
  return (
    <article>
      <PageBanner
        above={
          <>
            <Link href="/news">News</Link>, {formatDate(post.publishedDate)}
            {post.category ? `, ${post.category}` : ''}
          </>
        }
        heading={post.title}
        intro={post.excerpt}
      />
      <section className="panel">
        <div className="reading">
          {mediaUrl(post.image, 'large') && <img className="feature-img" src={mediaUrl(post.image, 'large')!} alt="" />}
          {post.content && <RichText data={post.content} className="prose" />}
        </div>
      </section>
    </article>
  )
}
