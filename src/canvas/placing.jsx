// Where may a piece of furniture go? Used by the 3D view, where a piece never
// goes into a wall or into another piece.
//   slide     the way of a piece that is pushed over the floor
//   freeSpot  the nearest free place for a new piece
//   wallSpot  the place on a wall for something that hangs
//   beforeWall  the place in front of a wall the mouse points at
//
// shapes is what the piece must keep out of (obstacles in clearance.jsx).
// Plain maths, no React or Three.js.

import { findWallAt, pointOnWall, wallLength } from './geometry.jsx'
import { hitsAny } from './clearance.jsx'
import wallSides, { acrossRange, roomOutlines } from './wallSides.jsx'

const STEP = 0.02 // metres: a move is checked every 2 cm along its way
const FAR = 1.6 // metres: how far around a spot a free one is looked for
const RING = 0.1 // metres from one circle of tries to the next
const WAYS = 24 // tries on each circle

const isFree = (piece, shapes, { x, y }) => !hitsAny({ ...piece, x, y }, shapes)

// How far a piece gets on its way from `from` to `to`. The way is checked in
// small steps, not only its end, so a piece never jumps over a wall or another
// piece to the free space behind it. A piece that is stopped first tries to go
// the rest of the way sideways or forwards only, so pushed against a wall at
// an angle it slides along it instead of sticking.
export const slide = (piece, shapes, from, to) => {
  // the furthest free point on the straight way from `a` to `b`
  const reach = (a, b) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / STEP))
    let last = a
    for (let i = 1; i <= steps; i++) {
      const p = { x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps }
      if (!isFree(piece, shapes, p)) break
      last = p
    }
    return last
  }
  let at = reach(from, to)
  // stopped on the way: go on along one axis, then the other
  at = reach(at, { x: to.x, y: at.y })
  return reach(at, { x: at.x, y: to.y })
}

// Is the point inside the outline? A line from it to the right crosses the
// outline an odd number of times then.
export const isInside = ({ x, y }, corners) =>
  corners.filter((a, i) => {
    const b = corners[(i + 1) % corners.length]
    return a.y > y !== b.y > y && x < a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x)
  }).length % 2 === 1

// The free place for a piece that is nearest to `point`, or null when there
// is none around it. The tries go outwards in circles. From the first one that
// is free, the piece is pushed back towards the point, so it ends right
// against what is in the way. It stays in the room the point is in: a wall is
// thin, and the garden behind it is often the nearest free place.
export const freeSpot = (piece, shapes, point, walls = []) => {
  if (isFree(piece, shapes, point)) return { x: point.x, y: point.y }
  const rooms = roomOutlines(walls)
  const roomOf = (p) => rooms.findIndex((corners) => isInside(p, corners))
  const room = roomOf(point)
  for (let r = RING; r <= FAR; r += RING) {
    for (let i = 0; i < WAYS; i++) {
      const angle = (i / WAYS) * Math.PI * 2
      const spot = { x: point.x + Math.cos(angle) * r, y: point.y + Math.sin(angle) * r }
      if (roomOf(spot) === room && isFree(piece, shapes, spot)) return slide(piece, shapes, spot, point)
    }
  }
  return null
}

// A wall seen from its `side`: n is the direction to its n side, face how far
// its surface is from its line. An outer wall is always used from the inside.
const surface = (wall, side, allWalls) => {
  const length = wallLength(wall)
  const n = { x: -(wall.end.y - wall.start.y) / length, y: (wall.end.x - wall.start.x) / length }
  const thick = wallSides(allWalls).get(wall.id).side
  const used = thick ? -thick : side
  const [low, high] = acrossRange(thick)
  return { n, side: used, face: used > 0 ? high : low }
}

// The mouse points at a wall, somewhere on its face or its top. This is the
// point on the floor 5 cm in front of it. from is where one looks from.
export const beforeWall = (point, wall, allWalls, from) => {
  const seen = findWallAt(from, [wall], Infinity).side
  const { n, side, face } = surface(wall, seen, allWalls)
  const on = pointOnWall(wall, findWallAt(point, [wall], Infinity).offset)
  const out = face + side * 0.05
  return { x: on.x + n.x * out, y: on.y + n.y * out }
}

// Where something that hangs (a picture, a curtain, an air conditioner) goes:
// on the nearest wall, with its back to it.
// Null when there is no wall.
export const wallSpot = (piece, walls, point, allWalls = walls) => {
  const near = findWallAt(point, walls.filter((wall) => wallLength(wall) > 0), Infinity)
  if (!near) return null
  const { wall } = near
  const length = wallLength(wall)
  const half = Math.min(piece.width, length) / 2
  const on = pointOnWall(wall, Math.min(Math.max(near.offset, half), length - half))
  const { n, side, face } = surface(wall, near.side, allWalls)
  const out = face + (side * piece.depth) / 2
  const turn = (Math.atan2(-n.x * side, n.y * side) * 180) / Math.PI // the front looks away from the wall
  return { x: on.x + n.x * out, y: on.y + n.y * out, rotation: (Math.round(turn * 100) / 100 + 360) % 360 }
}
