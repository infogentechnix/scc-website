import { cloudStoragePlugin } from '@payloadcms/plugin-cloud-storage'
import type { Adapter } from '@payloadcms/plugin-cloud-storage/types'
import { getStorageFilePath } from '@payloadcms/plugin-cloud-storage/utilities'
import { del, get, put } from '@vercel/blob'
import type { Plugin } from 'payload'

/** Token of the private Blob store. Receipts must never go to the public store that holds the site's photos. */
export const receiptsToken = () => process.env.RECEIPTS_BLOB_READ_WRITE_TOKEN || ''

/** On Vercel there is no disk to fall back on, so without the private store a receipt cannot be kept. */
export const canStoreReceipts = () => Boolean(receiptsToken()) || !process.env.VERCEL

/** Payload's own Vercel Blob plugin only supports public files, so receipts use this small adapter. */
const privateBlobAdapter =
  (token: string): Adapter =>
  ({ collection, prefix = '' }) => ({
    name: 'vercel-blob-private',
    handleUpload: async ({ data, file, storageFilePath }) => {
      await put(storageFilePath, file.buffer, {
        access: 'private',
        addRandomSuffix: false,
        contentType: file.mimeType,
        token,
      })
      return data
    },
    handleDelete: async ({ storageFilePath }) => {
      await del(storageFilePath, { token })
    },
    // Payload checks who is asking (the collection's `read` access) before it calls this.
    staticHandler: async (req, { doc, headers: incoming, params: { filename } }) => {
      try {
        const path = await getStorageFilePath({ collection, collectionPrefix: prefix, doc, filename, req })
        const file = await get(path, { access: 'private', token })
        if (file?.statusCode !== 200) return new Response('Not found', { status: 404 })
        const headers = new Headers(incoming)
        headers.set('Content-Type', file.blob.contentType)
        headers.set('Cache-Control', 'private, no-store')
        headers.set('X-Content-Type-Options', 'nosniff')
        // Strangers upload these files, so nothing inside one may run in a staff member's browser.
        headers.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; sandbox")
        return new Response(file.stream, { status: 200, headers })
      } catch (err) {
        req.payload.logger.error({ err, msg: 'Could not read a receipt from the private store' })
        return new Response('Could not open this receipt', { status: 500 })
      }
    },
  })

/** Keeps the `receipts` collection in the private store. Without a token (local development) files stay on disk. */
export const privateReceipts = (): Plugin => {
  const token = receiptsToken()
  if (token && token === process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error('RECEIPTS_BLOB_READ_WRITE_TOKEN must belong to a separate, private Blob store.')
  }
  return cloudStoragePlugin({
    enabled: Boolean(token),
    collections: { receipts: { adapter: privateBlobAdapter(token) } },
  })
}
