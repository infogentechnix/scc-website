import type { Field } from 'payload'

/** A button or link: a label and where it goes. */
export const linkFields: Field[] = [
  { name: 'label', type: 'text', required: true },
  {
    name: 'url',
    type: 'text',
    required: true,
    admin: { description: 'A page on this site such as /membership, or a full web address.' },
  },
  {
    name: 'style',
    type: 'select',
    defaultValue: 'outline',
    options: [
      { label: 'Filled', value: 'solid' },
      { label: 'Outline', value: 'outline' },
    ],
  },
]

export const buttonsField = (name = 'buttons', label = 'Buttons'): Field => ({
  name,
  label,
  type: 'array',
  maxRows: 3,
  fields: linkFields,
})
