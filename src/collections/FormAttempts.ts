import type { CollectionConfig } from 'payload'

/** Short-lived marks that limit how often one visitor can send a form (see `src/lib/formLimit.ts`). Not shown to anyone. */
export const FormAttempts: CollectionConfig = {
  slug: 'form-attempts',
  admin: { hidden: true },
  access: { read: () => false, create: () => false, update: () => false, delete: () => false },
  timestamps: true,
  fields: [{ name: 'visitor', type: 'text', required: true, index: true }],
}
