import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { PageView } from '@/components/PageView'
import { getPageBySlug, getPostBySlug } from '@/lib/payload'
import { formatDate, mediaUrl } from '@/lib/media'

export const revalidate = 300

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = await getPageBySlug(slug)
  const alternates = { canonical: `/${slug}` }
  const fallback = 'The Southern Communities Council is an advocacy, networking and support platform for people and communities from the Global South in New South Wales.'
  if (page) return { title: page.meta?.title || page.title, description: page.meta?.description || page.header?.intro || fallback, alternates }
  const post = await getPostBySlug(slug)
  if (post) return { title: post.title, description: post.excerpt || fallback, alternates, openGraph: { type: 'article' } }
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
      <section className="page-banner">
        <div className="wrap narrow">
          <div className="tag">
            News · {formatDate(post.publishedDate)}
            {post.category ? ` · ${post.category}` : ''}
          </div>
          <h1>{post.title}</h1>
          {post.excerpt && <p className="lead">{post.excerpt}</p>}
        </div>
      </section>
      <section>
        <div className="wrap narrow">
          {mediaUrl(post.image, 'large') && <img className="feature-img" src={mediaUrl(post.image, 'large')!} alt="" />}
          {post.content && <RichText data={post.content} className="prose" />}
        </div>
      </section>
    </article>
  )
}
