// Draws the whole 2D plan onto a canvas.
//
// The canvas is redrawn from scratch every time something changes. That is
// the normal way to work with the Canvas API: it has no objects to move
// around, only pixels, so we clear it and paint the current state again.
//
// drawPlan gets everything it needs as arguments and reads no store. The
// React component decides when to draw, this file only knows how. Because of
// that the same function also paints the PNG export.

import { GRID, PIXELS_PER_METRE, pointOnWall, wallLength } from './geometry.jsx'

// One set of colours for each theme (see useThemeStore), matching the rest
// of the site: navy blueprint paper in the dark theme, soft mist in the
// light one.
//
// On screen the plan has no background of its own: the canvas is
// see-through and the editor's backdrop (.app-backdrop in index.css) shows
// between the grid lines. paper is the background the exported PNG gets
// instead (planPng.jsx). ring is the inside of the corner rings.
const COLORS = {
  dark: {
    paper: '#060b1d',
    ring: '#0b1328',
    gridMinor: 'rgb(96 165 250 / 0.07)',
    gridMajor: 'rgb(96 165 250 / 0.2)',
    wall: '#e8edf8',
    preview: '#60a5fa', // blue-400
    opening: '#7dd3fc', // sky-300
    furniture: '#8da0c8',
    furnitureFill: 'rgb(96 165 250 / 0.08)',
    selected: '#f59e0b', // amber-500, the logo's amber
    label: '#8da0c8',
  },
  light: {
    paper: '#eef3fa',
    ring: '#ffffff',
    gridMinor: 'rgb(37 99 235 / 0.07)',
    gridMajor: 'rgb(37 99 235 / 0.2)',
    wall: '#0f1a3c',
    preview: '#2563eb', // blue-600
    opening: '#0284c7', // sky-600
    furniture: '#3a4866',
    furnitureFill: 'rgb(255 255 255 / 0.75)',
    selected: '#d97706', // amber-600
    label: '#3a4866',
  },
}

// the export's background for a theme
export const paperColor = (theme) => (COLORS[theme] || COLORS.dark).paper

// In every function below, `px` is the size of one screen pixel in metres.
// Line widths are given as a number of px, so a wall is the same thin line
// on screen at every zoom level.

const drawLine = (ctx, from, to) => {
  ctx.beginPath()
  ctx.moveTo(from.x, from.y)
  ctx.lineTo(to.x, to.y)
  ctx.stroke()
}

// Every grid line is a line that walls snap to: one each 25 cm, and a
// brighter one each full metre. i counts whole cells, which avoids the small
// rounding errors of adding 0.25 again and again.
const drawGrid = (ctx, size, scale, center, colors) => {
  const halfW = size.width / 2 / scale
  const halfH = size.height / 2 / scale
  const left = center.x - halfW
  const right = center.x + halfW
  const top = center.y - halfH
  const bottom = center.y + halfH
  const cellsPerMetre = 1 / GRID

  // picks the colour for line number i, or says to skip it
  const pickLine = (i) => {
    const major = i % cellsPerMetre === 0
    // when zoomed far out the 25 cm lines get too close, so only draw the metre lines
    if (!major && GRID * scale < 8) return false
    ctx.strokeStyle = major ? colors.gridMajor : colors.gridMinor
    return true
  }

  ctx.lineWidth = 1 / scale
  for (let i = Math.floor(left / GRID); i <= Math.ceil(right / GRID); i++) {
    if (pickLine(i)) drawLine(ctx, { x: i * GRID, y: top }, { x: i * GRID, y: bottom })
  }
  for (let i = Math.floor(top / GRID); i <= Math.ceil(bottom / GRID); i++) {
    if (pickLine(i)) drawLine(ctx, { x: left, y: i * GRID }, { x: right, y: i * GRID })
  }
}

const drawWall = (ctx, wall, color, px) => {
  ctx.strokeStyle = color
  ctx.lineWidth = 3 * px
  // round ends make the corner where two walls meet look joined
  ctx.lineCap = 'round'
  drawLine(ctx, wall.start, wall.end)
}

const drawOpening = (ctx, wall, opening, color, px, colors) => {
  const from = pointOnWall(wall, opening.offset - opening.width / 2)
  const to = pointOnWall(wall, opening.offset + opening.width / 2)
  const angle = Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x)
  ctx.lineCap = 'butt'

  // First cut a gap in the wall by painting over it with the background.
  // On screen there is no background colour, so there the gap is erased
  // instead ('destination-out' makes the canvas see-through where we draw).
  ctx.lineWidth = 6 * px
  if (colors.background) {
    ctx.strokeStyle = colors.background
    drawLine(ctx, from, to)
  } else {
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    drawLine(ctx, from, to)
    ctx.restore()
  }

  ctx.strokeStyle = color
  ctx.lineWidth = 1.5 * px

  if (opening.type === 'window') {
    // A window is a narrow box with a line through the middle. Moving and
    // turning the canvas to the wall lets us draw it as a simple flat box.
    ctx.save()
    ctx.translate(from.x, from.y)
    ctx.rotate(angle)
    ctx.strokeRect(0, -4 * px, opening.width, 8 * px)
    drawLine(ctx, { x: 0, y: 0 }, { x: opening.width, y: 0 })
    ctx.restore()
    return
  }

  // A door is drawn the way architects do: the open door leaf at a right
  // angle to the wall, and a quarter circle showing the path it swings
  // through. opening.side (1 or -1) decides which side of the wall that is.
  const open = angle + (opening.side * Math.PI) / 2
  const leafEnd = {
    x: from.x + Math.cos(open) * opening.width,
    y: from.y + Math.sin(open) * opening.width,
  }
  drawLine(ctx, from, leafEnd)
  ctx.lineWidth = 1 * px
  ctx.beginPath()
  ctx.arc(from.x, from.y, opening.width, Math.min(angle, open), Math.max(angle, open))
  ctx.stroke()
}

const drawFurniture = (ctx, piece, color, px, colors) => {
  const w = piece.width
  const d = piece.depth

  // move to the piece's centre and turn, then draw it as if it were not rotated
  ctx.save()
  ctx.translate(piece.x, piece.y)
  ctx.rotate((piece.rotation * Math.PI) / 180)

  ctx.fillStyle = colors.furnitureFill
  ctx.strokeStyle = color
  ctx.lineWidth = 1.5 * px
  ctx.fillRect(-w / 2, -d / 2, w, d)
  ctx.strokeRect(-w / 2, -d / 2, w, d)

  // a line near one edge marks the back, so you can see which way it faces
  const back = -d / 2 + Math.min(0.1, d * 0.2)
  drawLine(ctx, { x: -w / 2, y: back }, { x: w / 2, y: back })
  ctx.restore()
}

// Writes the wall's length above its middle, turned to run along the wall.
const drawLength = (ctx, wall, toScreen) => {
  const length = wallLength(wall)
  if (length === 0) return

  const a = toScreen(wall.start)
  const b = toScreen(wall.end)
  let angle = Math.atan2(b.y - a.y, b.x - a.x)
  // flip text that would be upside down
  if (angle > Math.PI / 2 || angle <= -Math.PI / 2) angle += Math.PI

  ctx.save()
  ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2)
  ctx.rotate(angle)
  ctx.font = '600 11.5px Inter, sans-serif'
  ctx.fillText(`${length.toFixed(2)} m`, 0, -10)
  ctx.restore()
}

const drawName = (ctx, piece, toScreen, scale) => {
  // a piece turned 90 degrees is as wide on screen as it is deep
  const sideways = piece.rotation % 180 !== 0
  const room = (sideways ? piece.depth : piece.width) * scale
  if (room < 30) return

  const centre = toScreen(piece)
  ctx.font = '500 11px Inter, sans-serif'
  // the last argument squeezes a long name to fit inside the piece
  ctx.fillText(piece.name, centre.x, centre.y, room - 8)
}

// scene = { walls, openings, furniture, zoom } plus these optional parts:
//   center      the plan position shown in the middle of the canvas
//   selectedId  id of the item to highlight
//   draft       the wall being drawn right now
//   ghost       the door or window that a click would place
//   ghostPiece  the furniture that a click would place
//   snapPoint   the grid point the next wall corner would land on
//   showCorners true to draw the grab rings on the wall corners
//   theme       'dark' (the default) or 'light'
//   background  a colour to fill the canvas with first; the PNG export
//               uses it (paperColor), on screen it is left out
//   dpr         real pixels per CSS pixel; the export sets its own, the
//               editor leaves it out and gets the screen's
const drawPlan = (ctx, size, scene) => {
  const { walls, openings, furniture, zoom, selectedId, draft, ghost, ghostPiece, snapPoint, showCorners } =
    scene
  const center = scene.center || { x: 0, y: 0 }
  const colors = { ...(COLORS[scene.theme] || COLORS.dark), background: scene.background || null }
  const scale = PIXELS_PER_METRE * zoom
  const px = 1 / scale
  // On sharp screens one CSS pixel is 2 or 3 real pixels. The canvas is made
  // that much bigger and everything is scaled up, otherwise lines look blurry.
  const dpr = scene.dpr || window.devicePixelRatio || 1

  const colorOf = (item, normal) => (item.id === selectedId ? colors.selected : normal)
  const wallOf = (opening) => walls.find((wall) => wall.id === opening.wallId)

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  if (colors.background) {
    ctx.fillStyle = colors.background
    ctx.fillRect(0, 0, size.width, size.height)
  } else {
    ctx.clearRect(0, 0, size.width, size.height)
  }

  // From here we draw in metres. The canvas does the conversion to pixels
  // for us, so zooming is just a different scale and no drawing code has to
  // know about it.
  ctx.translate(size.width / 2, size.height / 2)
  ctx.scale(scale, scale)
  ctx.translate(-center.x, -center.y)

  drawGrid(ctx, size, scale, center, colors)

  // furniture first, so walls are drawn over it where they touch
  for (const piece of furniture) drawFurniture(ctx, piece, colorOf(piece, colors.furniture), px, colors)
  for (const wall of walls) drawWall(ctx, wall, colorOf(wall, colors.wall), px)
  if (draft) drawWall(ctx, draft, colors.preview, px)

  // openings come after the walls because they paint a gap over them
  for (const opening of openings) {
    drawOpening(ctx, wallOf(opening), opening, colorOf(opening, colors.opening), px, colors)
  }
  if (ghost) drawOpening(ctx, wallOf(ghost), ghost, colors.preview, px, colors)
  if (ghostPiece) drawFurniture(ctx, ghostPiece, colors.preview, px, colors)

  // a small ring on every wall corner shows that it can be grabbed and moved
  if (showCorners) {
    // filled, so the wall line does not show through the ring
    ctx.fillStyle = colors.ring
    ctx.strokeStyle = colors.preview
    ctx.lineWidth = 1.5 * px
    for (const wall of walls) {
      for (const corner of [wall.start, wall.end]) {
        ctx.beginPath()
        ctx.arc(corner.x, corner.y, 4 * px, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
    }
  }

  if (snapPoint) {
    ctx.fillStyle = colors.preview
    ctx.beginPath()
    ctx.arc(snapPoint.x, snapPoint.y, 4 * px, 0, Math.PI * 2)
    ctx.fill()
  }

  // Back to pixels for the text, so it stays the same size at every zoom.
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const toScreen = (point) => ({
    x: size.width / 2 + (point.x - center.x) * scale,
    y: size.height / 2 + (point.y - center.y) * scale,
  })

  ctx.fillStyle = colors.label
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const wall of walls) drawLength(ctx, wall, toScreen)
  if (draft) drawLength(ctx, draft, toScreen)
  for (const piece of furniture) drawName(ctx, piece, toScreen, scale)
}

export default drawPlan
