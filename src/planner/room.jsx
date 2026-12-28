// The room as the planner sees it: its outline, and what is known about each
// wall. It is made from the same walls and openings the editor uses, so the
// planner can also arrange a room somebody has drawn, of any shape.
//
// Everything is in metres, x to the right and y down, like in the plan.

import { feet, inches } from '../lib/units.jsx'
import { OPENING_WIDTH, pointOnWall, snap, wallLength } from '../canvas/geometry.jsx'
import { roomOutlines, wallBands } from '../canvas/wallSides.jsx'
import { wallsOf } from '../data/roomShapes.jsx'

// is a point inside a ring of corners (or closer than `edge` to it)
export const isInside = (p, corners, edge = 0) => {
  let inside = false
  for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
    const [a, b] = [corners[i], corners[j]]
    if (edge) {
      const [x, y] = [b.x - a.x, b.y - a.y]
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1)))
      if (Math.hypot(p.x - a.x - t * x, p.y - a.y - t * y) <= edge) return true
    }
    if (a.y > p.y !== b.y > p.y && p.x < a.x + ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y)) inside = !inside
  }
  return inside
}

const areaOf = (corners) => Math.abs(corners.reduce((sum, a, i) => sum + a.x * corners[(i + 1) % corners.length].y - corners[(i + 1) % corners.length].x * a.y, 0)) / 2

// What people call a wall, looking at the plan: the top one is at the back
const nameOf = (n) => (Math.abs(n.y) > Math.abs(n.x) ? (n.y > 0 ? 'back' : 'front') : n.x > 0 ? 'left' : 'right')

// The quarter circle a door sweeps through, as a shape with straight sides
const swingOf = (wall, door) => {
  const hinge = pointOnWall(wall, door.offset - door.width / 2)
  const angle = Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x)
  const arc = Array.from({ length: 9 }, (_, i) => {
    const a = angle + ((door.side || 1) * i * Math.PI) / 16
    return { x: hinge.x + door.width * Math.cos(a), y: hinge.y + door.width * Math.sin(a) }
  })
  return [hinge, ...arc]
}

// All rooms of a plan as the corners of their outlines, the largest first
export const roomsIn = (walls) => roomOutlines(walls).sort((a, b) => areaOf(b) - areaOf(a))

// Returns null when the walls do not enclose a room. With several rooms in
// the plan the largest one is taken, if `corners` does not say which.
const toRoom = ({ walls, openings, corners = roomsIn(walls)[0] }) => {
  if (!corners) return null

  const sides = []
  for (const wall of walls) {
    const length = wallLength(wall)
    if (length < 0.05) continue
    const u = { x: (wall.end.x - wall.start.x) / length, y: (wall.end.y - wall.start.y) / length }
    const middle = pointOnWall(wall, length / 2)
    // n points into the room; a wall with the room on neither side is not ours
    const n = [{ x: -u.y, y: u.x }, { x: u.y, y: -u.x }].find((d) => isInside({ x: middle.x + d.x * 0.02, y: middle.y + d.y * 0.02 }, corners))
    if (!n) continue
    // Facing the wall from inside the room, e points to the right. A piece
    // with its back to this wall is turned by `rotation`.
    const e = { x: n.y, y: -n.x }
    const forward = e.x * u.x + e.y * u.y > 0
    const origin = forward ? wall.start : wall.end
    const along = (offset) => (forward ? offset : length - offset)
    sides.push({
      id: wall.id,
      name: nameOf(n),
      origin,
      e,
      n,
      length,
      rotation: (Math.atan2(-n.x, n.y) * 180) / Math.PI,
      openings: openings
        .filter((o) => o.wallId === wall.id)
        .map((o) => {
          const at = along(o.offset)
          return { type: o.type, at, from: at - o.width / 2, to: at + o.width / 2, width: o.width, centre: pointOnWall(wall, o.offset), opening: o, wall }
        }),
    })
  }

  const all = sides.flatMap((side) => side.openings.map((o) => ({ ...o, side })))
  const doors = all
    .filter((o) => o.type === 'door')
    .map((door) => {
      const { side, from, to } = door
      const swing = swingOf(door.wall, door.opening)
      const into = isInside(swing[5], corners)
      const at = (a, b) => ({ x: side.origin.x + side.e.x * a + side.n.x * b, y: side.origin.y + side.e.y * a + side.n.y * b })
      // room to step through the door, also when it opens to the other side
      const landing = [at(from, 0), at(to, 0), at(to, 0.62), at(from, 0.62)]
      const blocked = into ? [swing, landing] : [landing]
      // nobody gets at something that stands behind the open door
      const hinge = (swing[0].x - side.origin.x) * side.e.x + (swing[0].y - side.origin.y) * side.e.y
      const [a, b] = Math.abs(hinge - from) < 0.01 ? [0, from] : [to, side.length]
      if (into && b - a > 0.03 && b - a < 0.6) blocked.push([at(a, 0), at(b, 0), at(b, door.width), at(a, door.width)])
      // and this much should be free when one comes in
      const entry = [at(from, 0.62), at(to, 0.62), at(to, door.width + 0.55), at(from, door.width + 0.55)]
      return { ...door, blocked, entry }
    })

  return { corners, area: areaOf(corners), sides, doors, windows: all.filter((o) => o.type === 'window'), bands: wallBands(walls), walls, openings }
}

// The point `along` metres from the left end of a wall, `out` into the room
export const pointAt = ({ origin, e, n }, along, out = 0) => ({
  x: origin.x + e.x * along + n.x * out,
  y: origin.y + e.y * along + n.y * out,
})

// How far it is from a point to the next wall, going in direction d
export const depthFrom = (point, d, corners) => {
  let least = Infinity
  for (let i = 0; i < corners.length; i++) {
    const [p, q] = [corners[i], corners[(i + 1) % corners.length]]
    const [ex, ey] = [q.x - p.x, q.y - p.y]
    const det = ex * d.y - ey * d.x
    if (Math.abs(det) < 1e-9) continue
    const [ox, oy] = [p.x - point.x, p.y - point.y]
    const t = (ex * oy - ey * ox) / det
    const s = (d.x * oy - d.y * ox) / det
    if (t > 0.02 && s >= -1e-6 && s <= 1 + 1e-6) least = Math.min(least, t)
  }
  return least
}

// ---------- a room from words ----------

// A rectangular room for { width, depth, openings }. An opening says on
// which wall it is and where, as seen on the plan: 'left', 'middle' or
// 'right' for the back and front walls, 'back', 'middle' or 'front' for the
// side walls. A number from 0 to 1 is a place along the wall.
const order = ['back', 'right', 'front', 'left']
const firstEnd = { back: 'left', right: 'back', front: 'right', left: 'front' } // where the wall starts
export const drawRoom = ({ width, depth, openings }) => {
  const [w, d] = [snap(width), snap(depth)]
  const walls = wallsOf([{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: d }, { x: 0, y: d }])
  const taken = order.map(() => [])
  const placed = []
  // doors first, a window can give way
  for (const wish of [...openings].sort((a, b) => (a.type > b.type) - (a.type < b.type))) {
    const i = order.indexOf(wish.wall)
    const length = i % 2 ? d : w
    const size = Math.min(wish.width || (wish.type === 'door' ? OPENING_WIDTH.door : Math.min(feet(6), Math.max(feet(3), length * 0.38))), length - 0.3)
    if (size < 0.6) continue
    const edge = inches(6) + size / 2
    const asked = typeof wish.at === 'number' ? length * wish.at : !wish.at || wish.at === 'middle' ? length / 2 : wish.at === firstEnd[wish.wall] ? edge : length - edge
    const free = (at) => at >= edge - 0.01 && at <= length - edge + 0.01 && taken[i].every(([from, to]) => at + size / 2 < from - 0.1 || at - size / 2 > to + 0.1)
    const at = [asked, length * 0.3, length * 0.7, length * 0.5, edge, length - edge].find(free)
    if (at === undefined) continue
    taken[i].push([at - size / 2, at + size / 2])
    placed.push({ id: crypto.randomUUID(), type: wish.type, wallId: walls[i].id, offset: at, width: size, side: 1 })
  }
  return { walls, openings: placed }
}

export default toRoom
