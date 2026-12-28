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
export const hitsWall = (piece, bands) => {
  const corners = pieceCorners(piece)
  return bands.some((band) => overlap(corners, band, 0.005))
}

// A rug lies under other things, and things hung on a wall (lift) are above
// what stands below them, so neither takes up floor space.
export const solid = (piece) => piece.height >= 0.05 && !(piece.lift > 0)

// The shapes a piece must keep out of: every wall strip, and for a piece
// that stands on the floor, every other piece that does too.
export const obstacles = (piece, bands, furniture) =>
  solid(piece) ? [...bands, ...furniture.filter((p) => p.id !== piece.id && solid(p)).map(pieceCorners)] : bands

// is the piece inside any of the shapes (from obstacles)
export const hitsAny = (piece, shapes) => {
  const corners = pieceCorners(piece)
  return shapes.some((shape) => overlap(corners, shape, 0.005))
}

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

// For each side of the piece, the free space in front of it: rays go out
// from three points along the side, and the shortest one is kept, so a
// neighbour standing a little to one side is still found.
// Returns [{ from, to, length }], one for each side that faces something.
export const gaps = (piece, bands, furniture) => {
  const corners = pieceCorners(piece)
  // a wall or piece it already stands in is left out: that one is shown in
  // red, and measuring to its far side would make no sense
  const obstacles = [...bands, ...furniture.filter((p) => p.id !== piece.id).map(pieceCorners)].filter(
    (shape) => !overlap(corners, shape, 0.005),
  )
  const sides = obstacles.flatMap((shape) => shape.map((p, i) => [p, shape[(i + 1) % shape.length]]))

  const found = []
  for (let i = 0; i < 4; i++) {
    const a = corners[i]
    const b = corners[(i + 1) % 4]
    const len = Math.hypot(b.x - a.x, b.y - a.y)
    // the direction straight out of this side (the corners go clockwise on screen)
    const out = { x: (b.y - a.y) / len, y: -(b.x - a.x) / len }
    let best = null
    for (const f of [0.15, 0.5, 0.85]) {
      const from = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }
      const t = Math.min(...sides.map(([p, q]) => rayHit(from, out, p, q)))
      if (t < MAX_GAP && (!best || t < best.length)) {
        best = { from, to: { x: from.x + out.x * t, y: from.y + out.y * t }, length: t }
      }
    }
    // a piece standing against something needs no line
    if (best && best.length > 0.01) found.push(best)
  }
  return found
}
