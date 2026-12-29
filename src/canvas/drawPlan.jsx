// Draws the whole 2D plan onto a canvas.
//
// The canvas is redrawn from scratch every time something changes. That is
// the normal way to work with the Canvas API: it has no objects to move
// around, only pixels, so we clear it and paint the current state again.
//
// drawPlan gets everything it needs as arguments and reads no store. The
// React component decides when to draw, this file only knows how. Because of
// that the same function also paints the PNG export.
//
// Rooms have their real floor and the furniture is shown as it looks from
// above (planPictures.jsx), so the plan and the 3D view are clearly the same
// room. While a picture is not there yet, a piece is its outline.

import { GRID_LINE, MAJOR_EVERY, PIXELS_PER_METRE, fromBelow, pointOnWall, wallLength } from './geometry.jsx'
import { formatLength } from '../lib/units.jsx'
import wallSides, { acrossRange, roomOutlines, wallBand, wallBands } from './wallSides.jsx'
import { gaps, hitsAny, obstacles } from './clearance.jsx'

// One set of colours for each theme (see useThemeStore), matching the rest
// of the site: ink green paper in the dark theme, pale sage in the
// light one.
//
// On screen the plan has no background of its own: the canvas is
// see-through and the editor's backdrop (.app-backdrop in index.css) shows
// between the grid lines. paper is the background the exported PNG gets
// instead (planPng.jsx). ring is the inside of the corner rings.
const COLORS = {
  dark: {
    paper: '#0a1411',
    ring: '#0f1c18',
    gridMinor: 'rgb(154 177 167 / 0.07)',
    gridMajor: 'rgb(154 177 167 / 0.18)',
    wall: '#eaf1ed',
    wallFill: '#53665e',
    floorShade: 'rgb(8 16 13 / 0.22)', // a room at night: its floor is a little darker
    preview: '#63bd9f', // jade: what is being drawn
    opening: '#8fdbe0', // glass
    furniture: '#9ab1a7',
    furnitureFill: 'rgb(154 177 167 / 0.1)',
    selected: '#ebb14f', // brass: what is chosen
    label: '#9ab1a7',
    tag: 'rgb(10 20 17 / 0.78)', // behind a name, so it can be read on any picture
    tagText: '#eaf1ed',
    warning: '#f87171', // red-400: furniture standing in a wall
    gap: '#34d399', // emerald-400: free space around the selected piece
  },
  light: {
    paper: '#eef2ec',
    ring: '#ffffff',
    gridMinor: 'rgb(31 48 41 / 0.06)',
    gridMajor: 'rgb(31 48 41 / 0.16)',
    wall: '#13211c',
    wallFill: '#8b9a92',
    floorShade: null,
    preview: '#1f6b55',
    opening: '#0e7c86',
    furniture: '#32453c',
    furnitureFill: 'rgb(255 255 255 / 0.75)',
    selected: '#bf7e1f',
    label: '#32453c',
    tag: 'rgb(255 255 255 / 0.82)',
    tagText: '#1f3029',
    warning: '#dc2626', // red-600
    gap: '#059669', // emerald-600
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

// A grid line every foot and a brighter one every 5 feet. Corners snap to
// every half foot (GRID in geometry.jsx), between the lines as well. i counts
// whole feet, which avoids the small rounding errors of adding again and again.
const drawGrid = (ctx, size, scale, center, colors) => {
  const halfW = size.width / 2 / scale
  const halfH = size.height / 2 / scale
  const left = center.x - halfW
  const right = center.x + halfW
  const top = center.y - halfH
  const bottom = center.y + halfH

  // picks the colour for line number i, or says to skip it
  const pickLine = (i) => {
    const major = i % MAJOR_EVERY === 0
    // when zoomed far out the 1 ft lines get too close, so only draw the 5 ft lines
    if (!major && GRID_LINE * scale < 8) return false
    ctx.strokeStyle = major ? colors.gridMajor : colors.gridMinor
    return true
  }

  ctx.lineWidth = 1 / scale
  for (let i = Math.floor(left / GRID_LINE); i <= Math.ceil(right / GRID_LINE); i++) {
    if (pickLine(i)) drawLine(ctx, { x: i * GRID_LINE, y: top }, { x: i * GRID_LINE, y: bottom })
  }
  for (let i = Math.floor(top / GRID_LINE); i <= Math.ceil(bottom / GRID_LINE); i++) {
    if (pickLine(i)) drawLine(ctx, { x: left, y: i * GRID_LINE }, { x: right, y: i * GRID_LINE })
  }
}

const trace = (ctx, corners) => {
  corners.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
  ctx.closePath()
}

// The floor of every closed room, in its pattern and colour. floor comes
// from floorPicture; its grid is drawn again on top in a darker colour,
// because it still helps to see where a foot ends.
const drawFloors = (ctx, rooms, floor, drawLines, colors) => {
  if (!rooms.length) return
  ctx.save()
  ctx.beginPath()
  for (const corners of rooms) trace(ctx, corners)
  if (floor) {
    const pattern = ctx.createPattern(floor.image, 'repeat')
    const pixel = floor.metres / floor.image.width
    pattern.setTransform(new DOMMatrix().rotate(floor.turned ? 45 : 0).scale(pixel, pixel))
    ctx.fillStyle = pattern
  } else ctx.fillStyle = colors.floor
  ctx.fill()
  if (colors.floorShade) {
    ctx.fillStyle = colors.floorShade
    ctx.fill()
  }
  ctx.clip()
  drawLines({ gridMinor: 'rgb(20 14 6 / 0.07)', gridMajor: 'rgb(20 14 6 / 0.2)' })
  ctx.restore()
}

// A wall is its solid strip (the thickness grows outward from the drawn
// line, see wallSides.jsx), and the drawn line itself, which is the inside
// face of the room.
const drawWall = (ctx, wall, side, color, px, fill) => {
  ctx.fillStyle = fill
  ctx.beginPath()
  trace(ctx, wallBand(wall, side))
  ctx.fill()

  ctx.strokeStyle = color
  ctx.lineWidth = 2 * px
  ctx.lineCap = 'round'
  drawLine(ctx, wall.start, wall.end)
}

// the wall being drawn right now: just its line, its sides are not known yet
const drawDraft = (ctx, wall, color, px) => {
  ctx.strokeStyle = color
  ctx.lineWidth = 2 * px
  ctx.lineCap = 'round'
  drawLine(ctx, wall.start, wall.end)
}

// side is the wall's entry from wallSides: which side its thickness is on.
const drawOpening = (ctx, wall, side, opening, color, px, colors) => {
  const from = pointOnWall(wall, opening.offset - opening.width / 2)
  const angle = Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x)
  // the wall's thickness, measured across the line (see acrossRange)
  const [a0, a1] = acrossRange(side.side)
  ctx.lineCap = 'butt'

  // Moved and turned to the wall, the opening can be drawn as a flat box:
  // x runs along the wall from the opening's start, y across it.
  ctx.save()
  ctx.translate(from.x, from.y)
  ctx.rotate(angle)

  // First cut a gap through the whole wall by painting over it with the
  // background. On screen there is no background colour, so there the gap
  // is erased instead ('destination-out' makes the canvas see-through).
  const gap = [0, a0 - 2 * px, opening.width, a1 - a0 + 4 * px]
  if (colors.background) {
    ctx.fillStyle = colors.background
    ctx.fillRect(...gap)
  } else {
    ctx.save()
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillRect(...gap)
    ctx.restore()
  }

  ctx.strokeStyle = color
  ctx.lineWidth = 1.5 * px

  if (opening.type === 'window') {
    // a window is a box as thick as the wall, with a line through the middle
    ctx.strokeRect(0, a0, opening.width, a1 - a0)
    drawLine(ctx, { x: 0, y: (a0 + a1) / 2 }, { x: opening.width, y: (a0 + a1) / 2 })
    ctx.restore()
    return
  }
  // a door's frame: a short line across the wall at each end of the gap
  drawLine(ctx, { x: 0, y: a0 }, { x: 0, y: a1 })
  drawLine(ctx, { x: opening.width, y: a0 }, { x: opening.width, y: a1 })
  // a closed door lies in the gap, on the side it opens to
  if (opening.closed) ctx.strokeRect(0, opening.side > 0 ? a1 - 0.04 : a0, opening.width, 0.04)
  ctx.restore()

  // A door is drawn the way architects do: the open door leaf at a right
  // angle to the wall, and a quarter circle showing the path it swings
  // through. opening.side (1 or -1) decides which side of the wall that is.
  // Of a closed door only that path is left, as a dashed line.
  const open = angle + (opening.side * Math.PI) / 2
  const leafEnd = {
    x: from.x + Math.cos(open) * opening.width,
    y: from.y + Math.sin(open) * opening.width,
  }
  if (!opening.closed) drawLine(ctx, from, leafEnd)
  ctx.lineWidth = 1 * px
  if (opening.closed) ctx.setLineDash([4 * px, 4 * px])
  ctx.beginPath()
  ctx.arc(from.x, from.y, opening.width, Math.min(angle, open), Math.max(angle, open))
  ctx.stroke()
  ctx.setLineDash([])
}

// The piece seen from above. Its shadow falls the same way for every piece,
// however it is turned, and a taller one throws a longer one. (A canvas
// measures shadows in real pixels, so they need the scale.)
const drawPicture = (ctx, piece, { image, wide, deep }, pixels) => {
  const [w, d] = [piece.width * wide, piece.depth * deep]
  const tall = Math.min(1, (piece.height + (piece.lift || 0)) / 1.2)
  ctx.shadowColor = 'rgb(12 8 2 / 0.5)'
  ctx.shadowBlur = (0.02 + tall * 0.07) * pixels
  ctx.shadowOffsetX = tall * 0.022 * pixels
  ctx.shadowOffsetY = tall * 0.045 * pixels
  // what hangs from the ceiling must not hide what stands below it
  if (piece.lift > 1.5 && piece.depth > 0.3) ctx.globalAlpha = 0.5
  ctx.drawImage(image, -w / 2, -d / 2, w, d)
  ctx.globalAlpha = 1
  ctx.shadowColor = 'transparent'
}

// a piece standing inside a wall gets a red outline and a red tint
const drawFurniture = (ctx, piece, color, px, colors, warn = false, picture = null, pixels = 1) => {
  const w = piece.width
  const d = piece.depth

  // move to the piece's centre and turn, then draw it as if it were not rotated
  ctx.save()
  ctx.translate(piece.x, piece.y)
  ctx.rotate((piece.rotation * Math.PI) / 180)

  if (picture) {
    drawPicture(ctx, piece, picture, pixels)
    // only a chosen piece and one that is in the way get an outline
    if (warn) {
      ctx.globalAlpha = 0.28
      ctx.fillStyle = colors.warning
      ctx.fillRect(-w / 2, -d / 2, w, d)
      ctx.globalAlpha = 1
    }
    if (warn || color !== colors.furniture) {
      ctx.strokeStyle = warn ? colors.warning : color
      ctx.lineWidth = 2 * px
      ctx.strokeRect(-w / 2, -d / 2, w, d)
    }
    ctx.restore()
    return
  }

  ctx.fillStyle = warn ? colors.warning : colors.furnitureFill
  if (warn) ctx.globalAlpha = 0.18
  ctx.fillRect(-w / 2, -d / 2, w, d)
  ctx.globalAlpha = 1
  ctx.strokeStyle = warn ? colors.warning : color
  ctx.lineWidth = (warn ? 2 : 1.5) * px
  ctx.strokeRect(-w / 2, -d / 2, w, d)

  // a line near one edge marks the back, so you can see which way it faces
  const back = -d / 2 + Math.min(0.1, d * 0.2)
  drawLine(ctx, { x: -w / 2, y: back }, { x: w / 2, y: back })
  ctx.restore()
}

// Writes the wall's length next to its middle, on the outside of the wall
// (past its thickness, so the text never covers the wall or a window),
// turned to run along the wall.
const drawLength = (ctx, wall, side, toScreen, scale) => {
  const length = wallLength(wall)
  if (length === 0) return

  const a = toScreen(wall.start)
  const b = toScreen(wall.end)
  let angle = Math.atan2(b.y - a.y, b.x - a.x)
  // flip text that would be upside down
  if (angle > Math.PI / 2 || angle <= -Math.PI / 2) angle += Math.PI

  // n points across the wall; the outside is the side the thickness grows to
  const nx = -(b.y - a.y) / Math.hypot(b.x - a.x, b.y - a.y)
  const ny = (b.x - a.x) / Math.hypot(b.x - a.x, b.y - a.y)
  const [a0, a1] = acrossRange(side)
  const out = side < 0 ? a0 * scale - 10 : a1 * scale + 10 // pixels from the line

  ctx.save()
  ctx.translate((a.x + b.x) / 2 + nx * out, (a.y + b.y) / 2 + ny * out)
  ctx.rotate(angle)
  ctx.font = '600 11.5px Inter, sans-serif'
  ctx.fillText(formatLength(length), 0, 0)
  ctx.restore()
}

// The names of the furniture on small tags, with the size below when there
// is room for it. Tags never cover each other: a coffee table lies on a rug,
// so the rug's tag moves to another place on the rug, or is left out.
const drawNames = (ctx, furniture, toScreen, scale, colors, selectedId) => {
  const taken = []
  const isFree = (tag) => !taken.some((other) => Math.abs(tag.x - other.x) < (tag.w + other.w) / 2 + 2 && Math.abs(tag.y - other.y) < (tag.h + other.h) / 2 + 2)
  // the chosen piece first, then the small ones: a large one can give way
  const chosen = (piece) => (piece.id === selectedId ? 1 : 0)
  const order = [...furniture].sort((a, b) => chosen(b) - chosen(a) || a.width * a.depth - b.width * b.depth)

  for (const piece of order) {
    const angle = (piece.rotation * Math.PI) / 180
    const [cos, sin] = [Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle))]
    // how much of the screen the piece takes, also when it stands at an angle
    const wide = (piece.width * cos + piece.depth * sin) * scale
    const tall = (piece.width * sin + piece.depth * cos) * scale
    if (Math.max(wide, tall) < 44 && !chosen(piece)) continue

    ctx.font = '500 11px Inter, sans-serif'
    const name = ctx.measureText(piece.name).width
    ctx.font = '400 10px Inter, sans-serif'
    const size = `${formatLength(piece.width)} × ${formatLength(piece.depth)}`
    const withSize = tall >= 46 && wide >= 74
    const w = Math.max(name, withSize ? ctx.measureText(size).width : 0) + 12
    const h = withSize ? 30 : 17
    // a tag may be wider than a narrow piece, but not by much
    if (w > wide + 46 && !chosen(piece)) continue

    const centre = toScreen(piece)
    const reach = Math.max(0, tall / 2 - h / 2 - 4)
    const tag = [0, reach, -reach, reach / 2, -reach / 2].map((dy) => ({ x: centre.x, y: centre.y + dy, w, h })).find(isFree)
    if (!tag) continue
    taken.push(tag)

    ctx.fillStyle = colors.tag
    ctx.beginPath()
    ctx.roundRect(tag.x - w / 2, tag.y - h / 2, w, h, 5)
    ctx.fill()
    ctx.fillStyle = colors.tagText
    ctx.font = '500 11px Inter, sans-serif'
    ctx.fillText(piece.name, tag.x, tag.y - (withSize ? 6 : -0.5))
    if (withSize) {
      ctx.font = '400 10px Inter, sans-serif'
      ctx.globalAlpha = 0.75
      ctx.fillText(size, tag.x, tag.y + 7.5)
      ctx.globalAlpha = 1
    }
  }
}

// A measuring line from the selected piece to whatever is nearest on one
// side, with the free space written on it. Drawn in metres; the text is
// placed later in pixels (drawGapLabel).
const drawGapLine = (ctx, gap, color, px) => {
  ctx.strokeStyle = color
  ctx.lineWidth = 1.2 * px
  ctx.setLineDash([4 * px, 3 * px])
  drawLine(ctx, gap.from, gap.to)
  ctx.setLineDash([])
  // small ticks at both ends, square to the line
  const len = Math.hypot(gap.to.x - gap.from.x, gap.to.y - gap.from.y)
  const tx = (-(gap.to.y - gap.from.y) / len) * 4 * px
  const ty = ((gap.to.x - gap.from.x) / len) * 4 * px
  for (const p of [gap.from, gap.to]) drawLine(ctx, { x: p.x - tx, y: p.y - ty }, { x: p.x + tx, y: p.y + ty })
}

const drawGapLabel = (ctx, gap, toScreen, colors) => {
  const mid = toScreen({ x: (gap.from.x + gap.to.x) / 2, y: (gap.from.y + gap.to.y) / 2 })
  const text = formatLength(gap.length)
  ctx.font = '600 10.5px Inter, sans-serif'
  const width = ctx.measureText(text).width + 8
  // a small tag behind the text, so it can be read over grid and walls
  ctx.fillStyle = colors.background || colors.paper
  ctx.fillRect(mid.x - width / 2, mid.y - 8, width, 16)
  ctx.fillStyle = colors.gap
  ctx.fillText(text, mid.x, mid.y)
}

// scene = { walls, openings, furniture, zoom } plus these optional parts:
//   center      the plan position shown in the middle of the canvas
//   selectedId  id of the item to highlight
//   draft       the wall being drawn right now
//   ghost       the door or window that a click would place
//   ghostPiece  the furniture that a click would place
//   snapPoint   the grid point the next wall corner would land on
//   showCorners true to draw the grab rings on the wall corners
//   gliding     true while pieces are on their way to a new place (glide.jsx);
//               what they pass on the way is not a mistake, so nothing is red
//   showNames   false to name only the chosen piece
//   showLengths false to leave out the lengths of the walls
//   theme       'dark' (the default) or 'light'
//   pictureOf   (piece) => its picture from above, see planPictures.jsx
//   floor       the pattern of the floor, from floorPicture
//   floorColor  its colour, until the pattern is there
//   background  a colour to fill the canvas with first; the PNG export
//               uses it (paperColor), on screen it is left out
//   dpr         real pixels per CSS pixel; the export sets its own, the
//               editor leaves it out and gets the screen's
const drawPlan = (ctx, size, scene) => {
  const { walls, openings, furniture, zoom, selectedId, draft, ghost, ghostPiece, snapPoint, showCorners } =
    scene
  const center = scene.center || { x: 0, y: 0 }
  const pictureOf = scene.pictureOf || (() => null)
  const colors = { ...(COLORS[scene.theme] || COLORS.dark), background: scene.background || null, floor: scene.floorColor || 'transparent' }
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
  drawFloors(ctx, roomOutlines(walls), scene.floor, (lines) => drawGrid(ctx, size, scale, center, lines), colors)

  // which side every wall's thickness is on, and the walls as solid strips
  const sides = wallSides(walls)
  const bands = wallBands(walls)
  const sideOf = (wall) => sides.get(wall.id)

  // furniture first, so walls are drawn over it where they touch; a piece
  // standing in a wall or in another piece is red (clearance.jsx)
  for (const piece of fromBelow(furniture)) {
    const warn = !scene.gliding && hitsAny(piece, obstacles(piece, bands, furniture))
    drawFurniture(ctx, piece, colorOf(piece, colors.furniture), px, colors, warn, pictureOf(piece), scale * dpr)
  }
  for (const wall of walls) drawWall(ctx, wall, sideOf(wall), colorOf(wall, colors.wall), px, colors.wallFill)
  if (draft) drawDraft(ctx, draft, colors.preview, px)

  // openings come after the walls because they paint a gap over them
  for (const opening of openings) {
    const wall = wallOf(opening)
    drawOpening(ctx, wall, sideOf(wall), opening, colorOf(opening, colors.opening), px, colors)
  }
  if (ghost) drawOpening(ctx, wallOf(ghost), sideOf(wallOf(ghost)), ghost, colors.preview, px, colors)
  if (ghostPiece) {
    const warn = hitsAny(ghostPiece, obstacles(ghostPiece, bands, furniture))
    drawFurniture(ctx, ghostPiece, colors.preview, px, colors, warn, pictureOf(ghostPiece), scale * dpr)
  }

  // the free space around the selected piece, to the nearest wall or piece
  const selectedPiece = furniture.find((piece) => piece.id === selectedId)
  const spaces = selectedPiece ? gaps(selectedPiece, bands, furniture) : []
  for (const gap of spaces) drawGapLine(ctx, gap, colors.gap, px)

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
  if (scene.showLengths !== false) for (const wall of walls) drawLength(ctx, wall, sideOf(wall)?.side ?? 0, toScreen, scale)
  if (draft) drawLength(ctx, draft, 0, toScreen, scale)
  const named = scene.showNames === false ? furniture.filter((piece) => piece.id === selectedId) : furniture
  drawNames(ctx, named, toScreen, scale, colors, selectedId)
  for (const gap of spaces) drawGapLabel(ctx, gap, toScreen, colors)
}

export default drawPlan
