import type { CollectionConfig } from 'payload'
import { can, isAdmin } from '../access'

const readOnlyForms = {
  read: can('forms'),
  create: () => false, // only the website's own forms create these, through the server
  update: can('forms'),
  delete: isAdmin,
}

const status = {
  name: 'status',
  type: 'select' as const,
  defaultValue: 'new',
  admin: { position: 'sidebar' as const },
  options: [
    { label: 'New', value: 'new' },
    { label: 'In progress', value: 'in-progress' },
    { label: 'Done', value: 'done' },
  ],
}

const notes = { name: 'notes', label: 'Internal notes', type: 'textarea' as const, admin: { position: 'sidebar' as const } }

export const Receipts: CollectionConfig = {
  slug: 'receipts',
  admin: { group: 'Form submissions', description: 'Payment receipts people uploaded with a form.' },
  access: { read: can('forms'), create: () => false, update: isAdmin, delete: isAdmin },
  upload: { mimeTypes: ['image/*', 'application/pdf'] },
  fields: [{ name: 'uploadedBy', type: 'text' }],
}

export const MembershipApplications: CollectionConfig = {
  slug: 'membership-applications',
  labels: { singular: 'Membership application', plural: 'Membership applications' },
  admin: {
    useAsTitle: 'fullName',
    defaultColumns: ['fullName', 'email', 'membershipLevel', 'status', 'createdAt'],
    group: 'Form submissions',
  },
  access: readOnlyForms,
  fields: [
    status,
    notes,
    { name: 'applicationType', type: 'text' },
    { name: 'title', type: 'text' },
    { name: 'fullName', type: 'text', required: true },
    { name: 'address1', type: 'text' },
    { name: 'address2', type: 'text' },
    { name: 'townCity', type: 'text' },
    { name: 'postcode', type: 'text' },
    { name: 'primaryPhone', type: 'text' },
    { name: 'workPhone', type: 'text' },
    { name: 'mobilePhone', type: 'text' },
    { name: 'email', type: 'email', required: true },
    { name: 'membershipLevel', type: 'text' },
    { name: 'receipt', type: 'upload', relationTo: 'receipts' },
    { name: 'background', label: 'Ethnicity / cultural / diaspora background', type: 'text' },
    { name: 'countryOfOrigin', type: 'text' },
    { name: 'firstLanguage', type: 'text' },
    { name: 'affiliations', type: 'text' },
    { name: 'job', label: 'Job / profession', type: 'text' },
    { name: 'interests', label: 'Areas of interest', type: 'json' },
    { name: 'contributions', label: 'Areas of contribution', type: 'json' },
    { name: 'photoPermission', type: 'text' },
  ],
}

export const ContactMessages: CollectionConfig = {
  slug: 'contact-messages',
  labels: { singular: 'Contact message', plural: 'Contact messages' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'email', 'subject', 'status', 'createdAt'], group: 'Form submissions' },
  access: readOnlyForms,
  fields: [
    status,
    notes,
    { name: 'name', type: 'text', required: true },
    { name: 'email', type: 'email', required: true },
    { name: 'phone', type: 'text' },
    { name: 'subject', type: 'text' },
    { name: 'message', type: 'textarea', required: true },
  ],
}

export const Donations: CollectionConfig = {
  slug: 'donations',
  labels: { singular: 'Donation receipt', plural: 'Donation receipts' },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'email', 'amount', 'status', 'createdAt'], group: 'Form submissions' },
  access: readOnlyForms,
  fields: [
    status,
    notes,
    { name: 'name', type: 'text', required: true },
    { name: 'email', type: 'email', required: true },
    { name: 'phone', type: 'text' },
    { name: 'amount', type: 'text' },
    { name: 'message', type: 'textarea' },
    { name: 'receipt', type: 'upload', relationTo: 'receipts' },
  ],
}
