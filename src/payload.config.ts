import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { vercelBlobStorage } from '@payloadcms/storage-vercel-blob'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { BoardMembers } from './collections/BoardMembers'
import { Events } from './collections/Events'
import { FormAttempts } from './collections/FormAttempts'
import { GalleryAlbums } from './collections/GalleryAlbums'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { ContactMessages, Donations, MembershipApplications, Receipts } from './collections/Submissions'
import { Users } from './collections/Users'
import { SiteSettings } from './globals/SiteSettings'
import { privateReceipts } from './storage/privateReceipts'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || '',
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' · SCC admin', icons: [{ url: '/logo.png' }] },
    avatar: 'default',
    components: {
      graphics: { Logo: '@/components/admin/Logo#Logo', Icon: '@/components/admin/Logo#Icon' },
      afterNavLinks: ['@/components/admin/BusinessCards/links#NavLink'],
      views: {
        businessCards: {
          path: '/business-cards',
          exact: true,
          Component: '@/components/admin/BusinessCards#BusinessCards',
          meta: { title: 'Business cards' },
        },
      },
    },
  },
  collections: [
    Pages,
    Posts,
    Events,
    GalleryAlbums,
    BoardMembers,
    Media,
    MembershipApplications,
    ContactMessages,
    Donations,
    Receipts,
    FormAttempts,
    Users,
  ],
  globals: [SiteSettings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: 
        process.env.DATABASE_URL ||
        process.env.POSTGRES_URL ||
        // Vercel's Neon integration adds a prefix named after the store
        process.env.SCC_WEBSITE_DB_DATABASE_URL ||
        '' },
    // Tables are created from migrations in production; in development they follow the config.
    push: process.env.NODE_ENV !== 'production',
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  sharp,
  plugins: [
    vercelBlobStorage({
      enabled: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
      collections: { media: true }, // public files only; receipts are private, see below
      token: process.env.BLOB_READ_WRITE_TOKEN,
    }),
    privateReceipts(),
  ],
})
