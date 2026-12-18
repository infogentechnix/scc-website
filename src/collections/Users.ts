import type { CollectionConfig } from 'payload'
import { adminOrSelf, isAdmin, isAdminField, isAdminUser } from '../access'

export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role'],
    group: 'Settings',
    description:
      'People who can sign in. Admins can change everything. Editors can only change the pages and sections you give them.',
  },
  auth: true,
  access: {
    admin: ({ req }) => Boolean(req.user),
    create: isAdmin,
    read: adminOrSelf,
    update: adminOrSelf,
    delete: isAdmin,
    // The very first user can be created from the sign-up screen and becomes an admin.
  },
  hooks: {
    beforeChange: [
      async ({ data, operation, req }) => {
        if (operation === 'create') {
          const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
          if (totalDocs === 0) data.role = 'admin'
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'editor',
      saveToJWT: true,
      access: { create: isAdminField, update: isAdminField },
      options: [
        { label: 'Admin (full access)', value: 'admin' },
        { label: 'Editor (only what is assigned)', value: 'editor' },
      ],
    },
    {
      name: 'assignedPages',
      label: 'Pages this person can edit',
      type: 'relationship',
      relationTo: 'pages',
      hasMany: true,
      saveToJWT: true,
      access: { create: isAdminField, update: isAdminField },
      admin: {
        condition: (data) => data?.role !== 'admin',
        description: 'They can change the text and pictures on these pages, but cannot add or delete pages.',
      },
    },
    {
      name: 'permissions',
      label: 'Sections this person can manage',
      type: 'select',
      hasMany: true,
      saveToJWT: true,
      access: { create: isAdminField, update: isAdminField },
      admin: { condition: (data) => data?.role !== 'admin' },
      options: [
        { label: 'Gallery albums', value: 'gallery' },
        { label: 'Events', value: 'events' },
        { label: 'News', value: 'news' },
        { label: 'Board members', value: 'board' },
        { label: 'Form submissions (memberships, messages, donations)', value: 'forms' },
      ],
    },
  ],
}

export { isAdminUser }
