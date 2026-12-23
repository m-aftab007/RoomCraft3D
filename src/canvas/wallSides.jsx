// Which side of each wall its thickness goes on.
//
// The line the user draws is the INSIDE face of the wall, the way rooms are
// measured in real life: a room drawn 12 x 10 ft has 12 x 10 ft of floor
// between its walls, and the wall's thickness grows outward from the line.
//
// To know which side is "outward", the plan is split into its faces: the
// closed rooms and the open space around them. This is done the classic way
// for drawings made of lines: from every wall end, always take the next wall
// turning the same way, until you are back where you started. Each loop
// found is one face. The space around everything is the one face that goes
// round the other way (its area comes out with the opposite sign).
//
// For every wall that leaves:
//   room on one side, open space on the other   thickness goes to the open side
//   rooms on both sides (a wall between rooms)  thickness is centred
//   the same face on both sides (a loose wall)  thickness is centred
//
// Plain maths, no React or canvas, shared by the 2D plan, the 3D walls and
// the SVG export.

import { WALL_THICKNESS } from './geometry.jsx'

const keyOf = (p) => `${p.x},${p.y}`

// one wall's direction (u) and the direction to its left (n), both length 1
const axes = (wall) => {
  const dx = wall.end.x - wall.start.x
  const dy = wall.end.y - wall.start.y
  const length = Math.hypot(dx, dy)
  const u = { x: dx / length, y: dy / length }
  return { u, n: { x: -u.y, y: u.x }, length }
}

// Splits the plan into faces. Returns, for each wall id, the face on its
// n side and the face on the other side, and which faces are "outside".
const findFaces = (walls) => {
  // every wall gives two half-edges, one each way
  const halves = []
  const outgoing = new Map() // corner -> half-edges that start there
  for (const wall of walls) {
    if (keyOf(wall.start) === keyOf(wall.end)) continue
    for (const [from, to, forward] of [
      [wall.start, wall.end, true],
      [wall.end, wall.start, false],
    ]) {
      const half = { wall, from, to, forward, angle: Math.atan2(to.y - from.y, to.x - from.x), face: -1 }
      halves.push(half)
      if (!outgoing.has(keyOf(from))) outgoing.set(keyOf(from), [])
      outgoing.get(keyOf(from)).push(half)
    }
  }
  for (const list of outgoing.values()) list.sort((a, b) => a.angle - b.angle)

  // After arriving at a corner, leave by the half-edge just before the way
  // back, in angle order. Always choosing that way walks round one face.
  const next = (half) => {
    const list = outgoing.get(keyOf(half.to))
    const back = list.findIndex((h) => h.wall === half.wall && h.forward !== half.forward)
    return list[(back - 1 + list.length) % list.length]
  }

  const areas = []
  const outlines = [] // the corners of each face, in walking order
  for (const start of halves) {
    if (start.face !== -1) continue
    const id = areas.length
    const corners = []
    let twice = 0
    let half = start
    // a guard against a loop that never closes (should not happen)
    for (let steps = 0; half.face === -1 && steps <= halves.length; steps++) {
      half.face = id
      corners.push(half.from)
      twice += half.from.x * half.to.y - half.to.x * half.from.y
      half = next(half)
    }
    areas.push(twice / 2)
    outlines.push(corners)
  }
  return { halves, areas, outlines }
}

// Works out every wall's side. Returns a Map: wall id -> { side, extendStart, extendEnd }
//   side         1 or -1: the thickness goes to the wall's n side or the other side
//                0: the thickness is centred on the line
//   extendStart  how far the wall reaches past its start corner, and
//   extendEnd    past its end corner, so that outside corners are filled in
const compute = (walls) => {
  const { halves, areas } = findFaces(walls)
  // With this way of walking, rooms come out with a positive area and the
  // space around each group of walls with a negative one (or zero, for loose
  // walls that close nothing).
  const isOutside = (face) => areas[face] <= 1e-9

  const info = new Map()
  for (const wall of walls) {
    const forward = halves.find((h) => h.wall === wall && h.forward)
    if (!forward) {
      info.set(wall.id, { side: 0, extendStart: 0, extendEnd: 0 })
      continue
    }
    const backward = halves.find((h) => h.wall === wall && !h.forward)
    // the forward half-edge's face lies on the wall's n side, the backward one's on the other
    const onN = forward.face
    const offN = backward.face
    let side = 0
    if (onN !== offN && isOutside(onN) !== isOutside(offN)) side = isOutside(onN) ? 1 : -1
    info.set(wall.id, { side, extendStart: 0, extendEnd: 0 })
  }

  // How far each end reaches past its corner. A centred wall goes half a
  // thickness past it, as before. An outward wall goes a full thickness past
  // an outside corner, to fill the square there, and stops at an inside
  // corner, where going further would poke into the room.
  for (const wall of walls) {
    const mine = info.get(wall.id)
    if (keyOf(wall.start) === keyOf(wall.end)) continue
    const { n } = axes(wall)
    for (const end of ['start', 'end']) {
      const corner = wall[end]
      if (mine.side === 0) {
        mine[end === 'start' ? 'extendStart' : 'extendEnd'] = WALL_THICKNESS / 2
        continue
      }
      const outward = { x: n.x * mine.side, y: n.y * mine.side }
      const others = walls.filter(
        (w) => w !== wall && (keyOf(w.start) === keyOf(corner) || keyOf(w.end) === keyOf(corner)),
      )
      // another wall leaving this corner towards the room means an outside corner
      const outsideCorner = others.some((w) => {
        const far = keyOf(w.start) === keyOf(corner) ? w.end : w.start
        const length = Math.hypot(far.x - corner.x, far.y - corner.y) || 1
        const away = { x: (far.x - corner.x) / length, y: (far.y - corner.y) / length }
        return away.x * outward.x + away.y * outward.y < -1e-6
      })
      mine[end === 'start' ? 'extendStart' : 'extendEnd'] = outsideCorner ? WALL_THICKNESS : 0
    }
  }
  return info
}

// The plan is drawn again on every mouse move, so the answer for the
// current walls is kept until the walls change (the store always makes a
// new array when they do).
let lastWalls = null
let lastInfo = null
const wallSides = (walls) => {
  if (walls !== lastWalls) {
    lastWalls = walls
    lastInfo = compute(walls)
  }
  return lastInfo
}

// From where to where the thickness reaches, measured to the wall's n side
// of the line (negative numbers are on the other side).
export const acrossRange = (side) =>
  side === 0 ? [-WALL_THICKNESS / 2, WALL_THICKNESS / 2] : side > 0 ? [0, WALL_THICKNESS] : [-WALL_THICKNESS, 0]

// The four corners of the solid wall, as seen from above: a strip along the
// line, on its outward side, reaching past the corners where needed.
export const wallBand = (wall, sideInfo) => {
  const { u, n, length } = axes(wall)
  const [a0, a1] = acrossRange(sideInfo.side)
  const at = (along, across) => ({
    x: wall.start.x + u.x * along + n.x * across,
    y: wall.start.y + u.y * along + n.y * across,
  })
  const from = -sideInfo.extendStart
  const to = length + sideInfo.extendEnd
  return [at(from, a0), at(to, a0), at(to, a1), at(from, a1)]
}

// The closed rooms of the plan, each as the corners of its inside outline
// (the drawn lines). The 3D view lays a floor in each one. Walls that do
// not close a room give no outline.
export const roomOutlines = (walls) => {
  const { areas, outlines } = findFaces(walls)
  return outlines.filter((corners, face) => areas[face] > 1e-9 && corners.length >= 3)
}

// every wall as its four corners, for the overlap and distance checks
export const wallBands = (walls) => {
  const info = wallSides(walls)
  return walls
    .filter((wall) => keyOf(wall.start) !== keyOf(wall.end))
    .map((wall) => wallBand(wall, info.get(wall.id)))
}

export default wallSides
