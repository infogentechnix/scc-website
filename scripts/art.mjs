/**
 * Draws the site's dot artwork into public/art. Run with: node scripts/art.mjs
 *
 * Everything comes from the SCC logo: its turtle, the dot sizes and colours painted on its flippers, and the
 * water it swims through. Lines of dots follow each other at an even distance, as ripples do. It uses no
 * traditional Aboriginal symbols and copies no artist's work; please keep it that way.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const OCHRE = '#e27e36'
const SAND = '#e6b873'
const MINT = '#85e8bd'
const AQUA = '#3ad9b8'
const SEA = '#1c5a99'
const DEEP = '#15407a'
const TEAL = '#2fae8a'

// Each line of dots: colour, dot size, distance between dots. The list repeats outwards from the shapes.
const onNavy = [[OCHRE, 10, 15], [SAND, 4.5, 10], [MINT, 7, 12.5], [SEA, 11, 16], [AQUA, 4.5, 10], [DEEP, 9, 14], [MINT, 4, 11], [SEA, 7, 12], [SAND, 5, 12], [DEEP, 11, 16]]
const onWhite = [[OCHRE, 10, 15], [SAND, 5, 10], [TEAL, 7, 12.5], [MINT, 11, 16], ['#04112b', 4, 10], [MINT, 7, 12], [SEA, 5, 11], [SAND, 9, 14], [TEAL, 4.5, 11], ['#bfe9d8', 11, 16]]
// Quiet versions, only just lighter or darker than what they sit on, for behind text
const underNavy = ['#0b2148', '#0a2a4a', '#0d2650', '#2a2236', '#0b2148', '#0c3150', '#0d2650'].map((c, i) => [c, onNavy[i][1], onNavy[i][2]])
const underWhite = ['#fbe6d6', '#fbf1e0', '#d9f5e9', '#e4ecf5', '#d9f5e9', '#eef3f8', '#e2f7ee'].map((c, i) => [c, onNavy[i][1], onNavy[i][2]])
const GAP = 13.5

let seed = 7
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

/** Exact distance to the nearest filled pixel (Felzenszwalb and Huttenlocher). */
function distance(mask, w, h) {
  const g = Float64Array.from(mask, (m) => (m ? 0 : 1e9))
  const pass = (n, at) => {
    const f = Float64Array.from({ length: n }, (_, i) => g[at(i)])
    const v = new Int32Array(n)
    const z = new Float64Array(n + 1)
    let k = 0
    z[0] = -Infinity
    z[1] = Infinity
    for (let q = 1; q < n; q++) {
      let s
      while ((s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k])) <= z[k]) k--
      v[++k] = q
      z[k] = s
      z[k + 1] = Infinity
    }
    k = 0
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++
      g[at(q)] = (q - v[k]) ** 2 + f[v[k]]
    }
  }
  for (let x = 0; x < w; x++) pass(h, (i) => i * w + x)
  for (let y = 0; y < h; y++) pass(w, (i) => y * w + i)
  return g.map(Math.sqrt)
}

/**
 * One piece. `lines` are the currents, as x => y. `turtles` are { x, y, size, turn }.
 * `discs` are round spaces left clear for the logo, as { x, y, r }.
 * With `apart`, the turtles go in a second file. With `tile`, the piece repeats sideways without a seam, and with `tile: 'both'` downwards too.
 */
async function draw(name, { w, h, lines = [], turtles = [], discs = [], palette = onNavy, tile = false, first = 0, apart = false, keep = () => true }) {
  const pad = tile ? 200 : 40
  const both = tile === 'both'
  const W = w + pad * 2
  const H = h + pad * 2
  const mask = new Uint8Array(W * H)
  for (const line of lines)
    for (let x = 0; x < W; x++) {
      const y = Math.round(line(x - pad) + pad)
      for (const copy of both ? [y - h, y, y + h] : [y]) if (copy >= 0 && copy < H) mask[copy * W + x] = 1
    }
  for (const c of discs) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - pad - c.x, y - pad - c.y) < c.r) mask[y * W + x] = 1
  let images = ''
  for (const t of turtles) {
    const pic = sharp('public/hero/turtle.webp').resize({ height: t.size }).rotate(t.turn, { background: '#0000' })
    const { data, info } = await pic.clone().ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    const left = Math.round(t.x - info.width / 2)
    const top = Math.round(t.y - info.height / 2)
    for (let y = 0; y < info.height; y++)
      for (let x = 0; x < info.width; x++) {
        const px = left + x + pad
        const py = top + y + pad
        if (data[(y * info.width + x) * 4 + 3] > 100 && px >= 0 && py >= 0 && px < W && py < H) mask[py * W + px] = 1
      }
    const file = await sharp('public/hero/turtle.webp').resize({ height: Math.round(t.size * 1.6) }).rotate(t.turn, { background: '#0000' }).webp({ quality: 82 }).toBuffer()
    images += `<image x="${left}" y="${top}" width="${info.width}" height="${info.height}" href="data:image/webp;base64,${file.toString('base64')}"/>`
  }

  const d = distance(mask, W, H)
  const at = (x, y) => {
    const i = Math.min(W - 2, Math.max(0, Math.floor(x)))
    const j = Math.min(H - 2, Math.max(0, Math.floor(y)))
    const [a, b] = [x - i, y - j]
    return (d[j * W + i] * (1 - a) + d[j * W + i + 1] * a) * (1 - b) + (d[(j + 1) * W + i] * (1 - a) + d[(j + 1) * W + i + 1] * a) * b
  }
  const slope = (x, y) => {
    const gx = at(x + 1.5, y) - at(x - 1.5, y)
    const gy = at(x, y + 1.5) - at(x, y - 1.5)
    const l = Math.hypot(gx, gy) || 1
    return [gx / l, gy / l]
  }

  // Dots already placed, in a coarse grid, so that none touch
  const CELL = 16
  const placed = new Map()
  const wrap = (x) => (tile ? ((x % w) + w) % w : x)
  const wrapY = (y) => (both ? ((y % h) + h) % h : y)
  const free = (x, y, r) => {
    const cx = Math.floor(x / CELL)
    const cy = Math.floor(y / CELL)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const gx = tile ? wrap((cx + i) * CELL + 1) : (cx + i) * CELL
        const gy = both ? wrapY((cy + j) * CELL + 1) : (cy + j) * CELL
        for (const p of placed.get(`${Math.floor(gx / CELL)},${Math.floor(gy / CELL)}`) || []) {
          let dx = Math.abs(p[0] - x)
          let dy = Math.abs(p[1] - y)
          if (tile) dx = Math.min(dx, w - dx)
          if (both) dy = Math.min(dy, h - dy)
          if (Math.hypot(dx, dy) < p[2] + r) return false
        }
      }
    return true
  }
  const groups = new Map()
  const place = (x, y, [colour, size]) => {
    const p = [x, y, size / 2 + 0.9]
    const key = `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`
    placed.set(key, [...(placed.get(key) || []), p])
    if (!keep(x, y)) return
    // Three slightly different sizes, so the dots look put down by hand
    const width = (size * [0.9, 1, 1.1][Math.floor(rand() * 3)]).toFixed(1)
    const g = `${colour}" stroke-width="${width}`
    // A dot on the seam is drawn at both ends
    const xs = tile && x < 8 ? [x, x + w] : tile && x > w - 8 ? [x, x - w] : [x]
    const ys = both && y < 8 ? [y, y + h] : both && y > h - 8 ? [y, y - h] : [y]
    for (const px of xs) for (const py of ys) groups.set(g, (groups.get(g) || '') + `M${px.toFixed(1)} ${py.toFixed(1)}h0`)
  }

  const far = d.reduce((a, b) => Math.max(a, b), 0)
  for (let k = 0; ; k++) {
    const level = k * GAP + (turtles.length || discs.length ? 11 : GAP / 2)
    if (level > far) break
    const style = palette[(k + first) % palette.length]
    const [, size, step] = style
    const starts = []
    for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (Math.abs(d[y * W + x] - level) < 1.6) starts.push([x, y])
    for (const s of starts)
      for (const way of [1, -1]) {
        let [x, y] = s
        for (let n = 0; n < 4000; n++) {
          for (let i = 0; i < 3; i++) {
            const [gx, gy] = slope(x, y)
            const off = at(x, y) - level
            x -= gx * off
            y -= gy * off
          }
          const outX = wrap(x - pad)
          const outY = wrapY(y - pad)
          const inside = x > 2 && y > 2 && x < W - 3 && y < H - 3 && (!tile || (x >= pad - step && x < pad + w + step)) && (!both || (y >= pad - step && y < pad + h + step))
          const own = n === 0 && way === -1
          if (!inside || Math.abs(at(x, y) - level) > 1.5) break
          if (!own) {
            if (!free(outX, outY, Math.max(size / 2, step - size / 2 - 1.6))) break
            place(outX + (rand() - 0.5) * 0.9, outY + (rand() - 0.5) * 0.9, style)
          }
          const [gx, gy] = slope(x, y)
          x += -gy * step * way
          y += gx * step * way
        }
      }
  }
  const dots = [...groups].map(([g, path]) => `<path stroke="${g}" d="${path}"/>`).join('')
  const save = (file, content) => {
    writeFileSync(`public/art/${file}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${content}</svg>`)
    console.log(file, Math.round(content.length / 1024) + ' KB')
  }
  const painting = `<g fill="none" stroke-linecap="round">${dots}</g>`
  save(name, apart ? painting : painting + images)
  if (apart) save(`${name}-turtle`, images)
}

const wave = (y, height, length, shift = 0) => (x) => y + height * Math.sin((x / length) * Math.PI * 2 + shift) + height * 0.35 * Math.sin((x / length) * Math.PI * 4 + shift * 2)

// Page banners: the turtle at a different point of its swim on each. The site puts a swimming 3D turtle in the
// same place (src/components/TurtleScene.tsx), so the painted one goes in a file of its own, as the stand-in.
const swims = JSON.parse(readFileSync('src/components/paintings.json', 'utf8'))
const banner = { w: 1300, h: 640 }
await draw('banner-1', { ...banner, lines: [wave(560, 60, 1100, 0.5), wave(40, 45, 900, 2)], turtles: [swims[0]], apart: true })
await draw('banner-2', { ...banner, lines: [wave(90, 70, 1200, 3.4), wave(610, 40, 800, 1)], turtles: [swims[1]], apart: true, first: 2 })
await draw('banner-3', { ...banner, lines: [(x) => 700 - x * 0.42 + 40 * Math.sin(x / 130)], turtles: [swims[2]], apart: true, first: 5 })
await draw('banner-4', { ...banner, lines: [(x) => 40 + x * 0.4 + 45 * Math.sin(x / 150)], turtles: [swims[3]], apart: true, first: 7 })

// Bands that repeat sideways: between sections, along the top of white panels, and above the footer
const W = 1200
await draw('band', { w: W, h: 170, tile: true, lines: [wave(85, 24, W)], keep: (x, y) => Math.abs(y - wave(85, 24, W)(x)) < 48 })
await draw('edge', { w: W, h: 64, tile: true, palette: onWhite, lines: [wave(6, 12, W / 2)], keep: (x, y) => y < 40 + 14 * Math.sin((x / W) * Math.PI * 4 + 0.6) })
await draw('shore', { w: 1600, h: 300, tile: true, lines: [wave(250, 34, 1600, 1), wave(120, 40, 800, 2)], turtles: [{ x: 1180, y: 160, size: 190, turn: 78 }, { x: 420, y: 190, size: 110, turn: 96 }], keep: (x, y) => y > 46 + 34 * Math.sin((x / 1600) * Math.PI * 6) })

// Behind everything on the navy ground, and in the corner of white panels
await draw('ground', { w: W, h: 1000, tile: 'both', palette: underNavy, lines: [wave(200, 70, W), wave(700, 70, W)] })
await draw('wash', { w: 1000, h: 620, palette: underWhite, lines: [(x) => 660 - x * 0.5 + 40 * Math.sin(x / 120), (x) => 1000 - x * 0.35] })

// Business cards (src/lib/businessCard.ts): 10 units to the millimetre, 96 x 61 mm with the 3 mm that gets trimmed off
const card = { w: 960, h: 610 }
await draw('card-back', { ...card, lines: [wave(640, 40, 960, 0.5), wave(-30, 40, 960, 2)], discs: [{ x: 480, y: 305, r: 172 }] })
await draw('card-front', { ...card, palette: onWhite, turtles: [{ x: 775, y: 300, size: 235, turn: 24 }], keep: (x, y) => x > 640 + 38 * Math.sin(y / 95 + 0.4) + 0.00055 * (y - 305) ** 2 })
