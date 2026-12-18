import type { CollectionConfig } from 'payload'
import { isAdmin, isLoggedIn } from '../access'

export const Media: CollectionConfig = {
  slug: 'media',
  admin: { group: 'Content', description: 'Photos and files used across the site.' },
  access: {
    read: () => true,
    create: isLoggedIn,
    update: isLoggedIn,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'alt',
      label: 'Description (for screen readers)',
      type: 'text',
      required: true,
    },
    { name: 'caption', type: 'text' },
  ],
  upload: {
    mimeTypes: ['image/*'],
    imageSizes: [
      { name: 'thumb', width: 480, height: 480, position: 'centre' },
      { name: 'card', width: 960 },
      { name: 'large', width: 1920 },
    ],
    adminThumbnail: 'thumb',
    focalPoint: true,
  },
}
