import type { GlobalConfig } from 'payload'
import { isAdmin } from '../access'
import { revalidateGlobal } from '../hooks/revalidate'

const navLink = [
  { name: 'label', type: 'text' as const, required: true },
  { name: 'url', type: 'text' as const, required: true },
]

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  admin: { group: 'Settings' },
  access: { read: () => true, update: isAdmin },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Menu',
          fields: [
            {
              name: 'menu',
              type: 'array',
              admin: { description: 'The main menu. A link with sub-links becomes a dropdown.' },
              fields: [...navLink, { name: 'children', label: 'Sub-links', type: 'array', fields: navLink }],
            },
            { name: 'menuButton', label: 'Highlighted menu button', type: 'group', fields: navLink.map((f) => ({ ...f, required: false })) },
          ],
        },
        {
          label: 'Contact',
          fields: [
            { name: 'email', type: 'email' },
            { name: 'phones', type: 'array', fields: [{ name: 'number', type: 'text', required: true }] },
            {
              name: 'offices',
              type: 'array',
              fields: [
                { name: 'name', type: 'text', required: true },
                { name: 'address', type: 'textarea', required: true },
                { name: 'phone', type: 'text' },
              ],
            },
            {
              name: 'bank',
              label: 'Bank details for donations and membership fees',
              type: 'group',
              fields: [
                { name: 'accountName', type: 'text' },
                { name: 'bsb', label: 'BSB', type: 'text' },
                { name: 'accountNumber', type: 'text' },
              ],
            },
            {
              name: 'membershipLevels',
              label: 'Membership types and fees',
              type: 'array',
              admin: { description: 'Shown on the membership form. Leave empty to show the standard four types and fees.' },
              fields: [
                { name: 'name', type: 'text', required: true },
                { name: 'fee', label: 'Fee (for example $10 a year)', type: 'text', required: true },
                { name: 'description', type: 'textarea' },
              ],
            },
            {
              name: 'notifyEmail',
              label: 'Send new form submissions to',
              type: 'email',
              admin: { description: 'Needs email sending to be set up. Submissions are always saved here too.' },
            },
          ],
        },
        {
          label: 'Footer and social',
          fields: [
            { name: 'tagline', type: 'textarea' },
            { name: 'acknowledgement', label: 'Acknowledgement of Country', type: 'textarea' },
            {
              name: 'social',
              type: 'array',
              fields: [
                {
                  name: 'platform',
                  type: 'select',
                  required: true,
                  options: ['facebook', 'instagram', 'linkedin', 'youtube', 'x'].map((v) => ({ label: v, value: v })),
                },
                { name: 'url', type: 'text', required: true },
              ],
            },
            { name: 'footerColumns', type: 'array', fields: [{ name: 'heading', type: 'text', required: true }, { name: 'links', type: 'array', fields: navLink }] },
            { name: 'credit', type: 'text', admin: { description: 'Small line at the very bottom, for example a thank-you.' } },
          ],
        },
      ],
    },
  ],
}
