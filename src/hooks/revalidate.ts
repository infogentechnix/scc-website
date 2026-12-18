import type { CollectionAfterChangeHook, CollectionAfterDeleteHook, GlobalAfterChangeHook } from 'payload'
import { revalidatePath } from 'next/cache'

const safeRevalidate = () => {
  try {
    // Clear the whole site cache: content is small and links between pages are many.
    revalidatePath('/', 'layout')
  } catch {
    // Not running inside Next.js (for example the seed script): nothing to clear.
  }
}

export const revalidateAfterChange: CollectionAfterChangeHook = ({ doc, req }) => {
  if (!req.context?.disableRevalidate) safeRevalidate()
  return doc
}

export const revalidateAfterDelete: CollectionAfterDeleteHook = ({ doc, req }) => {
  if (!req.context?.disableRevalidate) safeRevalidate()
  return doc
}

export const revalidateGlobal: GlobalAfterChangeHook = ({ doc, req }) => {
  if (!req.context?.disableRevalidate) safeRevalidate()
  return doc
}
