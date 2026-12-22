import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { PageView } from '@/components/PageView'
import { getPageBySlug } from '@/lib/payload'

export const revalidate = 300

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageBySlug('home')
  return {
    title: { absolute: page?.meta?.title || 'Southern Communities Council (SCC)' },
    description: page?.meta?.description || undefined,
    alternates: { canonical: '/' },
  }
}

export default async function Home() {
  const page = await getPageBySlug('home')
  if (!page) notFound()
  return <PageView page={page} />
}
