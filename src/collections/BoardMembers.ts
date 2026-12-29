import type { CollectionConfig } from 'payload'
import { can } from '../access'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

export const BoardMembers: CollectionConfig = {
  slug: 'board-members',
  labels: { singular: 'Board member', plural: 'Board members' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'position', 'order'],
    group: 'Content',
  },
  defaultSort: 'order',
  access: { read: () => true, create: can('board'), update: can('board'), delete: can('board') },
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'position', label: 'Role on the board', type: 'text' },
    { name: 'photo', type: 'upload', relationTo: 'media' },
    { name: 'bio', type: 'textarea' },
    {
      name: 'order',
      type: 'number',
      defaultValue: 100,
      admin: { position: 'sidebar', description: 'Lower numbers show first.' },
    },
    {
      name: 'businessCard',
      type: 'ui',
      admin: { position: 'sidebar', components: { Field: '@/components/admin/BusinessCards/links#MemberButton' } },
    },
  ],
}
