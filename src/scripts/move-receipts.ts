/**
 * Moves receipts from the site's main Blob store into the receipts store.
 *
 *   npm run receipts:move                       only counts what would be done
 *   npm run receipts:move -- --copy             copies each receipt to the private store
 *   npm run receipts:move -- --delete-public    deletes a public file once its private copy is identical
 *
 * Needs DATABASE_URL, BLOB_READ_WRITE_TOKEN (public store) and RECEIPTS_BLOB_READ_WRITE_TOKEN (private store).
 * Safe to run again: finished receipts are skipped. Prints receipt numbers only, never names or file addresses.
 */
import 'dotenv/config'
import { getStorageFilePath } from '@payloadcms/plugin-cloud-storage/utilities'
import { del, get, put } from '@vercel/blob'
import { createLocalReq, getPayload, type TypeWithID } from 'payload'
import config from '../payload.config'

const copy = process.argv.includes('--copy'), deletePublic = process.argv.includes('--delete-public')
const publicToken = process.env.BLOB_READ_WRITE_TOKEN || '', privateToken = process.env.RECEIPTS_BLOB_READ_WRITE_TOKEN || ''

type Stored = { bytes: Buffer; type: string } | null
const read = async (path: string, access: 'public' | 'private', token: string): Promise<Stored> => {
  const file = await get(path, { access, token, useCache: false })
  if (file?.statusCode !== 200) return null
  return { bytes: Buffer.from(await new Response(file.stream).arrayBuffer()), type: file.blob.contentType }
}

async function main() {
  if (!publicToken || !privateToken) throw new Error('Set BLOB_READ_WRITE_TOKEN and RECEIPTS_BLOB_READ_WRITE_TOKEN first.')
  const payload = await getPayload({ config })
  const req = await createLocalReq({}, payload)
  const collection = payload.collections.receipts.config
  const { docs } = await payload.find({ collection: 'receipts', depth: 0, pagination: false, overrideAccess: true })
  const count = { receipts: docs.length, stillPublic: 0, copied: 0, deletedFromPublic: 0, missing: 0, problems: 0 }

  for (const doc of docs) {
    if (!doc.filename) continue
    try {
      const path = await getStorageFilePath({ collection, doc: doc as TypeWithID & { _objectKey?: string; prefix?: string }, filename: doc.filename, req })
      const open = await read(path, 'public', publicToken)
      let safe = await read(path, 'private', privateToken)
      if (!open) {
        if (!safe) { count.missing++; console.log(`Receipt ${doc.id}: no file in either store`) }
        continue
      }
      count.stillPublic++
      if (!safe && copy) {
        await put(path, open.bytes, { access: 'private', addRandomSuffix: false, contentType: open.type, token: privateToken })
        safe = await read(path, 'private', privateToken)
        count.copied++
      }
      if (safe && !safe.bytes.equals(open.bytes)) throw new Error('the private copy is different, so the public file was kept')
      if (safe && deletePublic) {
        await del(path, { token: publicToken })
        count.deletedFromPublic++
      }
    } catch (e) {
      count.problems++
      console.error(`Receipt ${doc.id}: ${e instanceof Error ? e.message : 'failed'}`)
    }
  }
  console.log(count)
  if (!copy && !deletePublic) console.log('Nothing was changed. Add --copy, and later --delete-public.')
  return count.problems ? 1 : 0
}

main().then((code) => process.exit(code), (e) => { console.error(e instanceof Error ? e.message : e); process.exit(1) })
