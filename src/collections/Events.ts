import type { CollectionConfig } from 'payload'
import { can, publishedOrLoggedIn } from '../access'
import { slugField } from '../fields/slug'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

export const Events: CollectionConfig = {
  slug: 'events',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'startDate', 'location', '_status'],
    group: 'Content',
    description: 'Shown on /event. Each event gets its own page at /event/its-address.',
  },
  defaultSort: 'startDate',
  versions: { drafts: true },
  access: { read: publishedOrLoggedIn, create: can('events'), update: can('events'), delete: can('events') },
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField(),
    {
      type: 'row',
      fields: [
        {
          name: 'startDate',
          label: 'Starts',
          type: 'date',
          required: true,
          admin: { date: { pickerAppearance: 'dayAndTime' } },
        },
        { name: 'endDate', label: 'Ends', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
      ],
    },
    { name: 'location', type: 'text' },
    { name: 'summary', type: 'textarea' },
    { name: 'image', type: 'upload', relationTo: 'media' },
    { name: 'description', type: 'richText' },
    {
      name: 'registrationUrl',
      label: 'Booking or registration link',
      type: 'text',
    },
  ],
}
