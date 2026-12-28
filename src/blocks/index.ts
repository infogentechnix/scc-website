import type { Block } from 'payload'
import { buttonsField, linkFields } from '../fields/link'

const intro = [
  // Not shown in the current design. Kept (hidden) so existing content and tables stay as they are.
  { name: 'tag', type: 'text' as const, admin: { hidden: true } },
  { name: 'heading', type: 'text' as const },
  { name: 'intro', type: 'textarea' as const },
]

export const Hero3D: Block = {
  slug: 'hero3d',
  labels: { singular: '3D welcome banner', plural: '3D welcome banners' },
  fields: [
    { name: 'tag', label: 'Motto under the buttons', type: 'text', defaultValue: 'Place · People · Peace' },
    { name: 'heading', type: 'text', required: true },
    { name: 'text', type: 'textarea' },
    buttonsField(),
  ],
}

export const ActionCards: Block = {
  slug: 'actionCards',
  labels: { singular: 'Action cards', plural: 'Action cards' },
  fields: [
    {
      name: 'cards',
      type: 'array',
      minRows: 1,
      maxRows: 4,
      fields: [
        {
          name: 'icon',
          type: 'select',
          defaultValue: 'heart',
          options: ['heart', 'people', 'calendar', 'star', 'mail'].map((v) => ({ label: v, value: v })),
        },
        { name: 'title', type: 'text', required: true },
        { name: 'text', type: 'textarea' },
        { name: 'url', type: 'text', required: true },
      ],
    },
  ],
}

export const TextImage: Block = {
  slug: 'textImage',
  labels: { singular: 'Text with pictures', plural: 'Text with pictures' },
  fields: [
    ...intro.slice(0, 2),
    { name: 'body', type: 'richText' },
    buttonsField(),
    {
      name: 'images',
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
      admin: { description: 'One or two pictures, or three to six to show as a collage.' },
    },
    {
      name: 'imageSide',
      type: 'select',
      defaultValue: 'right',
      options: [
        { label: 'Right', value: 'right' },
        { label: 'Left', value: 'left' },
      ],
    },
  ],
}

export const CardsGrid: Block = {
  slug: 'cardsGrid',
  labels: { singular: 'Grid of cards', plural: 'Grids of cards' },
  fields: [
    ...intro,
    { name: 'numbered', type: 'checkbox', defaultValue: true, admin: { hidden: true } },
    {
      name: 'cards',
      type: 'array',
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'text', type: 'textarea' },
        { name: 'url', type: 'text', admin: { description: 'Optional link.' } },
      ],
    },
  ],
}

export const ListBlock: Block = {
  slug: 'list',
  labels: { singular: 'Bullet list', plural: 'Bullet lists' },
  fields: [...intro, { name: 'items', type: 'array', fields: [{ name: 'text', type: 'text', required: true }] }],
}

export const Callout: Block = {
  slug: 'callout',
  labels: { singular: 'Highlighted panel', plural: 'Highlighted panels' },
  fields: [...intro.slice(0, 2), { name: 'text', type: 'textarea' }, buttonsField()],
}

export const Certification: Block = {
  slug: 'certification',
  labels: { singular: 'Certification', plural: 'Certifications' },
  fields: [
    { name: 'badge', type: 'text', defaultValue: 'Registered incorporated association · NSW' },
    { name: 'heading', type: 'text' },
    { name: 'text', type: 'textarea' },
  ],
}

export const RichTextBlock: Block = {
  slug: 'richText',
  labels: { singular: 'Text', plural: 'Text' },
  fields: [{ name: 'content', type: 'richText', required: true }],
}

export const EventsList: Block = {
  slug: 'eventsList',
  labels: { singular: 'Events list', plural: 'Events lists' },
  fields: [
    ...intro,
    { name: 'limit', type: 'number', defaultValue: 6 },
    { name: 'showPast', label: 'Also show past events', type: 'checkbox', defaultValue: false },
  ],
}

export const NewsList: Block = {
  slug: 'newsList',
  labels: { singular: 'News list', plural: 'News lists' },
  fields: [...intro, { name: 'limit', type: 'number', defaultValue: 6 }],
}

export const GalleryList: Block = {
  slug: 'galleryList',
  labels: { singular: 'Gallery albums', plural: 'Gallery albums' },
  fields: [...intro, { name: 'limit', type: 'number', admin: { description: 'Leave empty to show all albums.' } }],
}

export const BoardList: Block = {
  slug: 'boardList',
  labels: { singular: 'Board members list', plural: 'Board members lists' },
  fields: intro,
}

export const ContactDetails: Block = {
  slug: 'contactDetails',
  labels: { singular: 'Contact details and offices', plural: 'Contact details and offices' },
  fields: [...intro, { name: 'showForm', label: 'Show the contact form', type: 'checkbox', defaultValue: true }],
}

export const FormBlock: Block = {
  slug: 'form',
  labels: { singular: 'Form', plural: 'Forms' },
  fields: [
    ...intro,
    {
      name: 'form',
      type: 'select',
      required: true,
      options: [
        { label: 'Membership application', value: 'membership' },
        { label: 'Contact message', value: 'contact' },
        { label: 'Donation receipt', value: 'donation' },
      ],
    },
    {
      name: 'showBankDetails',
      label: 'Show bank details from Site settings',
      type: 'checkbox',
      defaultValue: false,
    },
  ],
}

export const ButtonsBlock: Block = {
  slug: 'buttons',
  labels: { singular: 'Buttons', plural: 'Buttons' },
  fields: [{ name: 'buttons', type: 'array', fields: linkFields }],
}

export const pageBlocks: Block[] = [
  Hero3D,
  ActionCards,
  TextImage,
  CardsGrid,
  ListBlock,
  Callout,
  Certification,
  RichTextBlock,
  EventsList,
  NewsList,
  GalleryList,
  BoardList,
  ContactDetails,
  FormBlock,
  ButtonsBlock,
]
