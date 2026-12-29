/**
 * The SCC business card: where everything goes, and the print file. Runs in the browser, so what an admin types
 * (a personal mobile number, for example) is never sent to or saved on the website.
 *
 * Measurements are millimetres from the top left of the sheet, which is the card plus the bleed on every side.
 * Words are turned into outlines once and used for both the preview and the PDF, so the two always match and a
 * print shop doesn't need the font.
 */
import fontkit, { type Font } from '@pdf-lib/fontkit'

export const CARD = { w: 90, h: 55, bleed: 3 }
const SHEET = { w: CARD.w + CARD.bleed * 2, h: CARD.h + CARD.bleed * 2 }
/** Artwork drawn by scripts/art.mjs, the same size as the sheet */
export const ART = { front: '/art/card-front.svg', back: '/art/card-back.svg' }
export const LOGO = { src: '/logo.png', size: 32 }
export const NAVY = '#04112b'
const SLATE = '#44546d'

const PT = 72 / 25.4 // points in a millimetre
const LEFT = CARD.bleed + 6
const WIDTH = 50 // stops short of the dots
const BOTTOM = SHEET.h - CARD.bleed - 6

export type CardDetails = { name: string; position: string; phone: string; email: string; website: string; address: string }
export type CardFonts = { regular: Font; semibold: Font }
export type CardLayout = { words: { d: string; colour: string }[]; problems: string[] }

export async function loadFonts(): Promise<CardFonts> {
  const load = async (weight: string) => {
    const res = await fetch(`/fonts/PlusJakartaSans-${weight}.ttf`)
    if (!res.ok) throw new Error(`Font not found: ${weight}`)
    return fontkit.create(new Uint8Array(await res.arrayBuffer()))
  }
  const [regular, semibold] = await Promise.all([load('Regular'), load('SemiBold')])
  return { regular, semibold }
}

const widthOf = (font: Font, text: string, size: number) => (font.layout(text).advanceWidth / font.unitsPerEm) * (size / PT)

const wrap = (font: Font, text: string, size: number) => {
  const lines: string[] = []
  // Only a word too long for a line is broken, at its hyphens
  const words = text.split(/\s+/).filter(Boolean).flatMap((w) => (widthOf(font, w, size) > WIDTH ? w.split(/(?<=-)/) : w))
  for (const word of words) {
    const last = lines.at(-1)
    const joined = last && last + (/\S-$/.test(last) ? '' : ' ') + word
    if (joined && widthOf(font, joined, size) <= WIDTH) lines[lines.length - 1] = joined
    else lines.push(word)
  }
  return lines
}

/** One line of words as an outline, sitting on `y`. */
function outline(font: Font, text: string, size: number, y: number) {
  const scale = size / PT / font.unitsPerEm
  const letters = { moveTo: 'M', lineTo: 'L', quadraticCurveTo: 'Q', bezierCurveTo: 'C', closePath: 'Z' }
  const run = font.layout(text)
  let pen = 0
  let d = ''
  run.glyphs.forEach((glyph, i) => {
    const at = run.positions[i]
    const { commands } = glyph.path as unknown as { commands: { command: keyof typeof letters; args: number[] }[] }
    for (const { command, args } of commands)
      d +=
        letters[command] +
        args
          .map((n, k) => (k % 2 ? y - (n + at.yOffset) * scale : LEFT + (pen + at.xOffset + n) * scale).toFixed(4))
          .join(' ')
    pen += at.xAdvance
  })
  return d
}

export function layoutFront(card: CardDetails, { regular, semibold }: CardFonts): CardLayout {
  const words: CardLayout['words'] = []
  const problems: string[] = []
  const put = (font: Font, text: string, size: number, y: number, colour: string) => {
    if (widthOf(font, text, size) > WIDTH + 0.01) problems.push(`“${text}” is too long for the card.`)
    words.push({ d: outline(font, text, size, y), colour })
  }

  const missing = new Set(
    Object.values(card).flatMap((text) => [...text].filter((c) => !/\s/.test(c) && !regular.hasGlyphForCodePoint(c.codePointAt(0)!))),
  )
  if (missing.size) problems.push(`The card’s font doesn’t have ${[...missing].join(' ')}. Try the name in English letters.`)

  // From the top: SCC, the name, the role
  put(semibold, 'Southern Communities Council', 7, CARD.bleed + 8, NAVY)
  let y = CARD.bleed + 17.5
  const name = card.name.trim()
  // A name that is a little too long gets smaller; a longer one takes two lines
  const size = [14, 13, 12].find((s) => widthOf(semibold, name, s) <= WIDTH) || [13, 12, 11].find((s) => wrap(semibold, name, s).length < 3) || 11
  for (const line of wrap(semibold, name, size)) {
    put(semibold, line, size, y, NAVY)
    y += 5.2
  }
  y -= 0.4
  for (const line of wrap(regular, card.position, 8)) {
    put(regular, line, 8, y, SLATE)
    y += 3.6
  }

  // From the bottom: how to reach them
  const address = card.address.split('\n').flatMap((line) => wrap(regular, line, 7))
  const reach = [card.phone, card.email, card.website].map((t) => t.trim()).filter(Boolean)
  let up = BOTTOM
  const line = (text: string) => {
    put(regular, text, [7.5, 7, 6.5, 6].find((s) => widthOf(regular, text, s) <= WIDTH) || 6, up, NAVY)
    up -= 3.5
  }
  for (const text of address.reverse()) {
    put(regular, text, 7, up, SLATE)
    up -= 3.3
  }
  if (address.length) up -= 0.9
  reach.reverse().forEach(line)
  // `y` and `up` are the next free lines from each end
  if (up < y - 3.6) problems.push('There is too much to fit. Shorten the name or role, or leave out the address.')

  return { words, problems }
}

const toPng = async (src: string) => {
  const img = new Image()
  img.src = src
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  canvas.getContext('2d')!.drawImage(img, 0, 0)
  return canvas.toDataURL('image/png')
}

/** A two-page PDF, front then back, at full size with bleed. */
export async function makePdf(name: string, front: CardLayout) {
  const pdf = await import('pdf-lib')
  const doc = await pdf.PDFDocument.create()
  doc.setTitle(`SCC business card: ${name}`)
  doc.setCreator('Southern Communities Council')
  const colourOf = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    return pdf.rgb(r, g, b)
  }

  const addPage = async (artwork: string) => {
    const page = doc.addPage([SHEET.w * PT, SHEET.h * PT])
    page.setTrimBox(CARD.bleed * PT, CARD.bleed * PT, CARD.w * PT, CARD.h * PT)
    page.setBleedBox(0, 0, SHEET.w * PT, SHEET.h * PT)
    const res = await fetch(artwork)
    if (!res.ok) throw new Error(`Artwork not found: ${artwork}`)
    const svg = new DOMParser().parseFromString(await res.text(), 'image/svg+xml')
    const unit = (SHEET.w * PT) / Number(svg.documentElement.getAttribute('width'))
    const top = SHEET.h * PT
    if (artwork === ART.back) page.drawRectangle({ width: SHEET.w * PT, height: top, color: colourOf(NAVY) })
    // Each dot is a line with no length and round ends, as in the SVG
    for (const path of svg.querySelectorAll('path')) {
      page.pushOperators(
        pdf.pushGraphicsState(),
        pdf.setLineCap(pdf.LineCapStyle.Round),
        pdf.setLineWidth(Number(path.getAttribute('stroke-width')) * unit),
        pdf.setStrokingColor(colourOf(path.getAttribute('stroke')!)),
        ...[...path.getAttribute('d')!.matchAll(/M([-\d.]+) ([-\d.]+)h0/g)].flatMap(([, x, y]) => {
          const at = [Number(x) * unit, top - Number(y) * unit] as const
          return [pdf.moveTo(...at), pdf.lineTo(...at)]
        }),
        pdf.stroke(),
        pdf.popGraphicsState(),
      )
    }
    for (const image of svg.querySelectorAll('image')) {
      const [x, y, width, height] = ['x', 'y', 'width', 'height'].map((k) => Number(image.getAttribute(k)) * unit)
      page.drawImage(await doc.embedPng(await toPng(image.getAttribute('href')!)), { x, y: top - y - height, width, height })
    }
    return page
  }

  const frontPage = await addPage(ART.front)
  for (const { d, colour } of front.words) frontPage.drawSvgPath(d, { x: 0, y: SHEET.h * PT, scale: PT, color: colourOf(colour) })

  const backPage = await addPage(ART.back)
  const size = LOGO.size * PT
  backPage.drawImage(await doc.embedPng(await toPng(LOGO.src)), {
    x: (SHEET.w * PT - size) / 2,
    y: (SHEET.h * PT - size) / 2,
    width: size,
    height: size,
  })
  return doc.save()
}
