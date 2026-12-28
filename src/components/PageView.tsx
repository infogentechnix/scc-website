import type { Page } from '@/payload-types'
import { getSettings } from '@/lib/payload'
import { PageBanner } from './PageBanner'
import { RenderBlocks } from './RenderBlocks'

export async function PageView({ page }: { page: Page }) {
  const settings = await getSettings()
  const isHome = page.slug === 'home'
  return (
    <>
      {!isHome && <PageBanner heading={page.header?.heading || page.title} intro={page.header?.intro} />}
      {isHome && page.layout?.[0]?.blockType !== 'hero3d' && <div className="nav-space" />}
      <RenderBlocks blocks={page.layout} settings={settings} isHome={isHome} />
    </>
  )
}
