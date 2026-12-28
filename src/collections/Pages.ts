import type { CollectionConfig } from 'payload'
import { canEditPage, isAdmin, publishedOrLoggedIn } from '../access'
import { pageBlocks } from '../blocks'
import { slugField } from '../fields/slug'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
    group: 'Content',
    description: 'Every page of the website. The page with the address "home" is the home page.',
    preview: (doc) => `/api/preview?path=/${doc.slug === 'home' ? '' : doc.slug}`,
  },
  versions: { drafts: { autosave: false }, maxPerDoc: 30 },
  access: {
    read: publishedOrLoggedIn,
    create: isAdmin,
    update: canEditPage,
    delete: isAdmin,
  },
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField('title', 'The page address, for example "about-us" for /about-us. Use "home" for the home page.'),
    {
      name: 'header',
      label: 'Page banner',
      type: 'group',
      admin: { description: 'The banner at the top of the page. Not shown on the home page.' },
      fields: [
        { name: 'tag', type: 'text', admin: { hidden: true } },
        { name: 'heading', type: 'text', admin: { description: 'Defaults to the page title.' } },
        { name: 'intro', type: 'textarea' },
      ],
    },
    { name: 'layout', label: 'Page content', type: 'blocks', blocks: pageBlocks },
    {
      name: 'meta',
      label: 'Search engines',
      type: 'group',
      admin: { position: 'sidebar' },
      fields: [
        { name: 'title', type: 'text' },
        { name: 'description', type: 'textarea' },
      ],
    },
  ],
}
