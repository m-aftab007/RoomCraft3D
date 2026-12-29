// Does furniture fit? Checks for the 2D plan and the 3D drag:
//   hitsWall  is a piece standing inside a wall
//   obstacles / hitsAny  the walls and the other pieces a piece must keep
//             out of, and whether it is in one (it is then drawn red)
//   gaps      the free space from the selected piece to the nearest wall or
//             piece on each of its four sides (drawn as measuring lines)
//
// Walls are their solid strips here (wallBands in wallSides.jsx), so the
// numbers are the real free space between the inside of a wall and the
// piece. Plain maths, no React or canvas.

import standardRecipes from '../data/standardRecipes.jsx'

// the four corners of a piece as seen from above, turned by its rotation
export const pieceCorners = (piece) => {
  const angle = (piece.rotation * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const w = piece.width / 2
  const d = piece.depth / 2
  return [
    [-w, -d],
    [w, -d],
    [w, d],
    [-w, d],
  ].map(([x, y]) => ({ x: piece.x + x * cos - y * sin, y: piece.y + x * sin + y * cos }))
}

// What a piece really covers of the floor, as one or two shapes without
// dents: a round table is round, and an L-shaped sofa or a corner desk is two
// rectangles, so that a coffee table can stand in its inside corner.
const roundKinds = new Set(['floorlamp', 'tablelamp', 'pendant', 'fan', 'ceilinglight', 'plant', 'vase', 'basket'])
const roundUnlessSaid = new Set(['side', 'stool', 'pouf'])
const roundModels = new Set(['round-table', 'tulip-table', 'pedestal-table', 'stool', 'tall-plant', 'bushy-plant', 'small-plant'])

export const footprints = (piece) => {
  const recipe = piece.recipe || (piece.model ? null : standardRecipes[piece.itemId ?? piece.kind ?? piece.id])
  const { type, options = {} } = recipe || {}
  const { width, depth } = piece
  const angle = (piece.rotation * Math.PI) / 180
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  // a part of the piece, given from its own middle
  const part = (x, y, w, d) => pieceCorners({ x: piece.x + x * cos - y * sin, y: piece.y + x * sin + y * cos, width: w, depth: d, rotation: piece.rotation })

  const shape = options.shape ?? (roundUnlessSaid.has(type) ? 'round' : null)
  if (shape === 'round' || shape === 'oval' || (roundKinds.has(type) && !['arc', 'square'].includes(options.style)) || (piece.model && roundModels.has(piece.itemId))) {
    return [Array.from({ length: 12 }, (_, i) => {
      const [x, y] = [(Math.cos((i * Math.PI) / 6) * width) / 2, (Math.sin((i * Math.PI) / 6) * depth) / 2]
      return { x: piece.x + x * cos - y * sin, y: piece.y + x * sin + y * cos }
    })]
  }
  if (type === 'sofa' && ['left', 'right'].includes(options.chaise) && depth > 1.1) {
    const long = Math.min(1, Math.max(0.75, width * 0.32))
    return [part(0, -depth / 2 + 0.475, width, 0.95), part((options.chaise === 'left' ? -1 : 1) * (width / 2 - long / 2), 0, long, depth)]
  }
  if (type === 'desk' && options.corner === 'yes') {
    const deep = Math.min(0.62, depth * 0.45)
    return [part(0, -depth / 2 + deep / 2, width, deep), part(-width / 2 + deep / 2, 0, deep, depth)]
  }
  return [pieceCorners(piece)]
}

// Two shapes with straight sides and no dents overlap unless some line
// separates them. It is enough to try the directions square to each side
// (the "separating axis" test): if both shapes' shadows on one of those
// directions do not meet, they do not overlap.
export const overlap = (a, b, slack) => {
  for (const shape of [a, b]) {
    for (let i = 0; i < shape.length; i++) {
      const p = shape[i]
      const q = shape[(i + 1) % shape.length]
      const axis = { x: q.y - p.y, y: p.x - q.x }
      const length = Math.hypot(axis.x, axis.y)
      if (length === 0) continue
      const shadow = (s) => s.map((c) => (c.x * axis.x + c.y * axis.y) / length)
      const sa = shadow(a)
      const sb = shadow(b)
      if (Math.max(...sa) <= Math.min(...sb) + slack || Math.max(...sb) <= Math.min(...sa) + slack) return false
    }
  }
  return true
}

// Standing right against a wall is fine; only going into it counts. The
// slack (half a centimetre) also absorbs rounding.
const SLACK = 0.005
export const hitsWall = (piece, bands) => footprints(piece).some((shape) => bands.some((band) => overlap(shape, band, SLACK)))

// A rug lies under other things, and things hung on a wall (lift) are above
// what stands below them, so neither takes up floor space.
export const solid = (piece) => piece.height >= 0.05 && !(piece.lift > 0)

// The shapes a piece must keep out of: every wall strip, and for a piece
// that stands on the floor, every other piece that does too.
export const obstacles = (piece, bands, furniture) =>
  solid(piece) ? [...bands, ...furniture.filter((p) => p.id !== piece.id && solid(p)).flatMap(footprints)] : bands

// is the piece inside any of the shapes (from obstacles)
export const hitsAny = (piece, shapes) => footprints(piece).some((own) => shapes.some((shape) => overlap(own, shape, SLACK)))

// A place for a copy of a piece: right of it, left of it, in front or behind,
// whichever is free first. If none is, the right one.
export const spotBeside = (piece, bands, furniture) => {
  const angle = (piece.rotation * Math.PI) / 180
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const [along, forward] = [piece.width + 0.05, piece.depth + 0.05]
  const spots = [[along, 0], [-along, 0], [0, forward], [0, -forward]].map(([a, b]) => ({ x: piece.x + a * cos - b * sin, y: piece.y + a * sin + b * cos }))
  const shapes = [...obstacles(piece, bands, furniture), pieceCorners(piece)]
  return spots.find((spot) => !hitsAny({ ...piece, ...spot }, shapes)) || spots[0]
}

// Where a ray from `origin` going `dir` (length 1) first crosses the side
// from p to q: its distance, or Infinity when it misses.
const rayHit = (origin, dir, p, q) => {
  const ex = q.x - p.x
  const ey = q.y - p.y
  const det = dir.x * -ey - dir.y * -ex
  if (Math.abs(det) < 1e-12) return Infinity // parallel
  const ox = p.x - origin.x
  const oy = p.y - origin.y
  const t = (ox * -ey - oy * -ex) / det // along the ray
  const s = (dir.x * oy - dir.y * ox) / det // along the side, 0..1
  return t > 1e-6 && s >= 0 && s <= 1 ? t : Infinity
}

const MAX_GAP = 9 // metres (about 30 ft); further than this is not measured
const sidesOf = (shapes) => shapes.flatMap((shape) => shape.map((p, i) => [p, shape[(i + 1) % shape.length]]))

// For each side of the piece, the free space in front of it. Three rays go
// out from the middle of the piece, spread along that side, so a neighbour
// standing a little to one side is found too; the shortest one is kept. What
// counts is from where a ray leaves the piece, so a round table is measured
// from its round edge.
//
// Only what the piece must keep out of is measured to: not the rug it stands
// on, and not the lamp above it. A rug itself, or a picture on the wall, is
// measured to the walls.
//
// Returns [{ from, to, length }], one for each side that faces something.
export const gaps = (piece, bands, furniture) => {
  const own = footprints(piece)
  // a wall or piece it already stands in is left out: that one is shown in
  // red, and measuring to its far side would make no sense
  const free = obstacles(piece, bands, furniture).filter((shape) => !own.some((part) => overlap(part, shape, SLACK)))
  const [edges, sides] = [sidesOf(own), sidesOf(free)]

  const angle = (piece.rotation * Math.PI) / 180
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const found = []
  // straight out of the back, the right, the front and the left, and how long that side is
  for (const [x, y, long] of [[0, -1, piece.width], [1, 0, piece.depth], [0, 1, piece.width], [-1, 0, piece.depth]]) {
    const out = { x: x * cos - y * sin, y: x * sin + y * cos }
    let best = null
    for (const part of [-0.35, 0, 0.35]) {
      const start = { x: piece.x - out.y * long * part, y: piece.y + out.x * long * part }
      const reach = ([p, q]) => rayHit(start, out, p, q)
      const leaves = Math.max(0, ...edges.map(reach).filter(Number.isFinite))
      // (a wall the piece stands right against is met where the ray leaves)
      const meets = Math.min(...sides.map(reach).filter((t) => t > leaves - SLACK))
      const length = meets - leaves
      if (length > MAX_GAP || (best && length >= best.length)) continue
      const [from, to] = [leaves, meets].map((t) => ({ x: start.x + out.x * t, y: start.y + out.y * t }))
      best = { from, to, length }
    }
    // a piece standing against something needs no line
    if (best && best.length > 0.01) found.push(best)
  }
  return found
}
