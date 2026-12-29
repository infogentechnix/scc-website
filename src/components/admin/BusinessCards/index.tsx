import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { Gutter, SetStepNav } from '@payloadcms/ui'
import { redirect } from 'next/navigation'
import { isAdminUser } from '@/access'
import { CardMaker } from './CardMaker'

/** /admin/business-cards. Payload leaves the access check of custom screens to the screen itself. */
export async function BusinessCards({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, permissions, locale, visibleEntities } = initPageResult
  const member = typeof searchParams?.member === 'string' ? searchParams.member : undefined
  if (!req.user) {
    const here = `/admin/business-cards${member ? `?member=${encodeURIComponent(member)}` : ''}`
    redirect(`/admin/login?redirect=${encodeURIComponent(here)}`)
  }
  if (!isAdminUser(req.user)) redirect('/admin')

  const [members, settings] = await Promise.all([
    req.payload.find({ collection: 'board-members', sort: 'order', pagination: false, depth: 0, req }),
    req.payload.findGlobal({ slug: 'site-settings', depth: 0, req }),
  ])

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      req={req}
      searchParams={searchParams}
      user={req.user}
      visibleEntities={{ collections: visibleEntities.collections, globals: visibleEntities.globals }}
    >
      <SetStepNav nav={[{ label: 'Business cards' }]} />
      <Gutter className="card-maker">
        <h1>Business cards</h1>
        <CardMaker
          members={members.docs.map(({ id, name, position }) => ({ id: String(id), name, position: position || '' }))}
          initialMember={member}
          email={settings.email || ''}
          phone={settings.phones?.[0]?.number || ''}
          offices={(settings.offices || []).map(({ name, address }) => ({ name, address }))}
        />
      </Gutter>
    </DefaultTemplate>
  )
}
