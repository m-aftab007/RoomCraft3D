// The floor plan as an SVG drawing, for the export.
//
// SVG is a vector format: it stays sharp at any size, prints well, and
// opens in any browser and in drawing programs (Illustrator, Inkscape,
// Figma). The drawing follows the 2D plan: walls at their real thickness,
// doors with their swing, windows, furniture with its name, and the length
// of every wall, plus a title and a 5 ft scale bar.
//
// The complete design is also stored inside the file, in a <metadata>
// element that drawing programs ignore. Import on My Projects reads it back
// (see designFile.jsx), so an exported plan can become a project again.

import { getBounds, pointOnWall, wallLength } from '../canvas/geometry.jsx'
import { DESIGN_TAG, wrapDesign } from './designFile.jsx'
import { FOOT, feet, formatLength } from '../lib/units.jsx'
import wallSides, { acrossRange, wallBand } from '../canvas/wallSides.jsx'

const S = 100 // drawing units per metre
const MARGIN = feet(3) // space around the room
const TITLE = 1.1 // metres of space below the room for the title
const BAR = 5 // feet, the length of the scale bar

const COLOURS = {
  paper: '#ffffff',
  grid: '#e2e8f0',
  wall: '#0f172a',
  opening: '#0284c7',
  furniture: '#64748b',
  furnitureFill: '#f8fafc',
  text: '#334155',
}

// text in SVG must not contain & < > or quotes as they are
const escape = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const n = (value) => +value.toFixed(2) // short numbers keep the file small
const pt = (p) => `${n(p.x * S)} ${n(p.y * S)}`

// a wall as its solid strip, outside the drawn line (see wallSides.jsx)
const wallSvg = (wall, side) => `<polygon points="${wallBand(wall, side).map(pt).join(' ')}"/>`

const openingSvg = (wall, side, opening) => {
  const from = pointOnWall(wall, opening.offset - opening.width / 2)
  const to = pointOnWall(wall, opening.offset + opening.width / 2)
  const angle = Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x)
  const w = n(opening.width * S)
  const deg = n((angle * 180) / Math.PI)
  // the wall's thickness, measured across its line
  const [a0, a1] = acrossRange(side.side).map((a) => n(a * S))
  // turned to the wall: x runs along it from the opening's start, y across it
  const turned = `transform="translate(${pt(from)}) rotate(${deg})"`
  // the gap through the whole wall, painted in the paper colour
  const gap = `<rect ${turned} x="0" y="${a0 - 1}" width="${w}" height="${n(a1 - a0 + 2)}" fill="${COLOURS.paper}"/>`

  if (opening.type === 'window') {
    // a frame as thick as the wall, with a line through the middle
    const mid = n((a0 + a1) / 2)
    return `${gap}<g ${turned} stroke="${COLOURS.opening}" stroke-width="2" fill="none"><rect x="0" y="${a0}" width="${w}" height="${n(a1 - a0)}"/><line x1="0" y1="${mid}" x2="${w}" y2="${mid}"/></g>`
  }

  // a door: the open leaf at a right angle to the wall, and the quarter
  // circle it swings through. side (1 or -1) is the side it opens to.
  const open = angle + (opening.side * Math.PI) / 2
  const leaf = { x: from.x + Math.cos(open) * opening.width, y: from.y + Math.sin(open) * opening.width }
  const r = n(opening.width * S)
  const sweep = opening.side > 0 ? 1 : 0
  const frame = `<g ${turned} stroke="${COLOURS.opening}" stroke-width="2"><line x1="0" y1="${a0}" x2="0" y2="${a1}"/><line x1="${w}" y1="${a0}" x2="${w}" y2="${a1}"/></g>`
  return `${gap}${frame}<g stroke="${COLOURS.opening}" fill="none"><line x1="${n(from.x * S)}" y1="${n(from.y * S)}" x2="${n(leaf.x * S)}" y2="${n(leaf.y * S)}" stroke-width="2.5"/><path d="M${pt(to)} A${r} ${r} 0 0 ${sweep} ${pt(leaf)}" stroke-width="1.5" stroke-dasharray="6 4"/></g>`
}

const furnitureSvg = (piece) => {
  const w = n(piece.width * S)
  const d = n(piece.depth * S)
  // a line near one edge marks the back, as in the 2D plan
  const back = n(-d / 2 + Math.min(0.1 * S, d * 0.2))
  return `<g transform="translate(${pt(piece)}) rotate(${n(piece.rotation)})"><rect x="${-w / 2}" y="${-d / 2}" width="${w}" height="${d}" rx="3"/><line x1="${-w / 2}" y1="${back}" x2="${w / 2}" y2="${back}"/></g>`
}

// the piece's name in its middle, if the piece is wide enough for it
const nameSvg = (piece) => {
  const sideways = piece.rotation % 180 !== 0
  const room = (sideways ? piece.depth : piece.width) * S
  if (room < 45) return ''
  // a name too long for the piece is squeezed to fit (about 7.5 units a letter)
  const squeeze = piece.name.length * 7.5 > room - 10 ? ` textLength="${n(room - 10)}" lengthAdjust="spacingAndGlyphs"` : ''
  return `<text x="${n(piece.x * S)}" y="${n(piece.y * S + 5)}"${squeeze}>${escape(piece.name)}</text>`
}

// the wall's length, written along the wall next to its middle, outside the
// wall's thickness so it never covers the wall or a window
const lengthSvg = (wall, side) => {
  const length = wallLength(wall)
  if (length === 0) return ''
  let deg = (Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x) * 180) / Math.PI
  // keep the text the right way up
  if (deg > 90 || deg <= -90) deg += 180
  // n points across the wall; the outside is the side the thickness grows to
  const nx = -(wall.end.y - wall.start.y) / length
  const ny = (wall.end.x - wall.start.x) / length
  const [a0, a1] = acrossRange(side)
  const out = side < 0 ? a0 - 0.2 : a1 + 0.2 // metres from the line
  const at = { x: (wall.start.x + wall.end.x) / 2 + nx * out, y: (wall.start.y + wall.end.y) / 2 + ny * out }
  return `<text transform="translate(${pt(at)}) rotate(${n(deg)})" dominant-baseline="middle">${formatLength(length)}</text>`
}

// design: the whole design (names, colours, walls, openings, furniture)
const planSvg = (design) => {
  const { walls, openings, furniture, projectName, roomName } = design
  const box = getBounds({ walls, furniture })
  const left = (box.minX - MARGIN) * S
  const top = (box.minY - MARGIN) * S
  const width = (box.maxX - box.minX + MARGIN * 2) * S
  const height = (box.maxY - box.minY + MARGIN * 2 + TITLE) * S
  const wallOf = (opening) => walls.find((wall) => wall.id === opening.wallId)
  const sides = wallSides(walls)

  // a light grid line every foot (i counts feet)
  const grid = []
  for (let i = Math.ceil((box.minX - MARGIN) / FOOT); i * FOOT <= box.maxX + MARGIN; i++) {
    const x = n(i * FOOT * S)
    grid.push(`<line x1="${x}" y1="${n(top)}" x2="${x}" y2="${n(top + (box.maxY - box.minY + MARGIN * 2) * S)}"/>`)
  }
  for (let i = Math.ceil((box.minY - MARGIN) / FOOT); i * FOOT <= box.maxY + MARGIN; i++) {
    const y = n(i * FOOT * S)
    grid.push(`<line x1="${n(left)}" y1="${y}" x2="${n(left + width)}" y2="${y}"/>`)
  }

  // the title and a 5 ft scale bar, below the room
  const bar = feet(BAR) * S
  const base = (box.maxY + MARGIN) * S + 45
  const date = new Date().toLocaleDateString()
  const title = [
    `<text x="${n(left + 40)}" y="${n(base)}" font-size="30" font-weight="700" fill="${COLOURS.wall}">${escape(projectName || 'Untitled Project')}</text>`,
    `<text x="${n(left + 40)}" y="${n(base + 30)}" font-size="18" fill="${COLOURS.text}">${escape(roomName || '')} · Exported from RoomCraft3D · ${escape(date)}</text>`,
    `<g transform="translate(${n(left + width - 40 - bar)} ${n(base - 10)})" stroke="${COLOURS.wall}" stroke-width="2"><line x1="0" y1="0" x2="${n(bar)}" y2="0"/><line x1="0" y1="-6" x2="0" y2="6"/><line x1="${n(bar)}" y1="-6" x2="${n(bar)}" y2="6"/></g>`,
    `<text x="${n(left + width - 40 - bar / 2)}" y="${n(base + 18)}" font-size="16" text-anchor="middle" fill="${COLOURS.text}">${BAR} ft</text>`,
  ]

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(left)} ${n(top)} ${n(width)} ${n(height)}" width="${n(width)}" height="${n(height)}" font-family="Inter, Arial, sans-serif">
<title>${escape(projectName || 'Floor plan')}</title>
<metadata id="${DESIGN_TAG}">${wrapDesign(design)}</metadata>
<rect x="${n(left)}" y="${n(top)}" width="${n(width)}" height="${n(height)}" fill="${COLOURS.paper}"/>
<g stroke="${COLOURS.grid}" stroke-width="1">${grid.join('')}</g>
<g fill="${COLOURS.furnitureFill}" stroke="${COLOURS.furniture}" stroke-width="2">${furniture.map(furnitureSvg).join('')}</g>
<g fill="${COLOURS.wall}">${walls.map((wall) => wallSvg(wall, sides.get(wall.id))).join('')}</g>
${openings.map((opening) => (wallOf(opening) ? openingSvg(wallOf(opening), sides.get(opening.wallId), opening) : '')).join('')}
<g font-size="16" fill="${COLOURS.text}" text-anchor="middle">${walls.map((wall) => lengthSvg(wall, sides.get(wall.id)?.side ?? 0)).join('')}</g>
<g font-size="14" fill="${COLOURS.furniture}" text-anchor="middle">${furniture.map(nameSvg).join('')}</g>
${title.join('\n')}
</svg>
`
}

export default planSvg
