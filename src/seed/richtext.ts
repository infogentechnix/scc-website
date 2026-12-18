/** Builds Lexical rich text (the editor's format) from simple blocks of text. */
type Node = Record<string, unknown>

const text = (t: string, bold = false): Node => ({ type: 'text', text: t, format: bold ? 1 : 0, detail: 0, mode: 'normal', style: '', version: 1 })
const el = (type: string, children: Node[], extra: Node = {}): Node => ({ type, children, direction: 'ltr', format: '', indent: 0, version: 1, ...extra })

export type RtBlock = string | { h: 2 | 3 | 4; text: string } | { ul: string[] }

export function rt(blocks: RtBlock[]) {
  const children = blocks.map((b) => {
    if (typeof b === 'string') return el('paragraph', [text(b)], { textFormat: 0, textStyle: '' })
    if ('h' in b) return el('heading', [text(b.text)], { tag: `h${b.h}` })
    return el(
      'list',
      b.ul.map((li, i) => el('listitem', [text(li)], { value: i + 1 })),
      { listType: 'bullet', start: 1, tag: 'ul' },
    )
  })
  return { root: { type: 'root', children, direction: 'ltr' as const, format: '' as const, indent: 0, version: 1 } }
}
