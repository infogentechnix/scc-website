import type { CollectionConfig } from 'payload'
import { can } from '../access'
import { slugField } from '../fields/slug'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

export const GalleryAlbums: CollectionConfig = {
  slug: 'gallery-albums',
  labels: { singular: 'Gallery album', plural: 'Gallery albums' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'date', 'source', 'updatedAt'],
    group: 'Content',
    description: 'Photo albums shown on /our-gallery, newest date first.',
  },
  defaultSort: '-date',
  access: {
    read: () => true,
    create: can('gallery'),
    update: can('gallery'),
    delete: can('gallery'),
  },
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField(),
    {
      name: 'date',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'd MMM yyyy' } },
    },
    { name: 'description', type: 'textarea' },
    {
      name: 'cover',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Optional. The first photo is used if empty.' },
    },
    {
      name: 'photos',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      required: true,
    },
    {
      name: 'hidden',
      label: 'Hide from the website',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
    {
      name: 'source',
      type: 'select',
      defaultValue: 'manual',
      admin: { position: 'sidebar', readOnly: true, description: 'Where this album came from.' },
      options: [
        { label: 'Added here', value: 'manual' },
        { label: 'Facebook', value: 'facebook' },
        { label: 'Instagram', value: 'instagram' },
      ],
    },
    { name: 'externalId', type: 'text', index: true, admin: { position: 'sidebar', readOnly: true } },
    { name: 'externalUrl', type: 'text', admin: { position: 'sidebar', readOnly: true } },
  ],
}
