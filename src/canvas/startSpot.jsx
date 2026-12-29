// Where somebody who walks into the room stands first, and which way they
// look: just inside the door of the largest room, with the room in front of
// them. Without a door, or when furniture stands there, it is a corner.
//
// Plain maths, no React or Three.js.

import { getBounds, pointOnWall, wallLength } from './geometry.jsx'
import { hitsAny, obstacles } from './clearance.jsx'
import { isInside } from './placing.jsx'
import { roomOutlines, wallBands } from './wallSides.jsx'

const FROM_DOOR = 1.15 // metres: past the open door leaf
const FROM_CORNER = 0.55
const PERSON = { id: 'person', width: 0.4, depth: 0.4, height: 1.7, rotation: 0 }

const sizeOf = (corners) =>
  Math.abs(corners.reduce((sum, a, i) => sum + a.x * corners[(i + 1) % corners.length].y - corners[(i + 1) % corners.length].x * a.y, 0)) / 2

// Returns { x, y, angle }. angle is the turn to the left from looking up the
// plan, in radians, the way walkControls counts it.
const startSpot = ({ walls, openings, furniture }) => {
  const box = getBounds({ walls, furniture })
  const centre = { x: (box.minX + box.maxX) / 2, y: (box.minY + box.maxY) / 2 }
  const room = roomOutlines(walls).sort((a, b) => sizeOf(b) - sizeOf(a))[0]
  if (!room) return { ...centre, angle: 0 }

  const xs = room.map((p) => p.x)
  const ys = room.map((p) => p.y)
  const middle = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 }

  // both sides of every door; only the one in this room is kept below
  const atDoors = openings
    .filter((o) => o.type === 'door')
    .flatMap((door) => {
      const wall = walls.find((w) => w.id === door.wallId)
      const length = wallLength(wall)
      const on = pointOnWall(wall, door.offset)
      const n = { x: -(wall.end.y - wall.start.y) / length, y: (wall.end.x - wall.start.x) / length }
      return [1, -1].map((side) => ({ x: on.x + n.x * side * FROM_DOOR, y: on.y + n.y * side * FROM_DOOR }))
    })
  // a step out of every corner towards the middle, the furthest corner first
  const far = (p) => Math.hypot(p.x - middle.x, p.y - middle.y)
  const atCorners = [...room]
    .sort((a, b) => far(b) - far(a))
    .map((p) => ({ x: p.x + Math.sign(middle.x - p.x) * FROM_CORNER, y: p.y + Math.sign(middle.y - p.y) * FROM_CORNER }))

  const shapes = obstacles(PERSON, wallBands(walls), furniture)
  const spots = [...atDoors, ...atCorners].filter((p) => isInside(p, room))
  const spot = spots.find((p) => !hitsAny({ ...PERSON, ...p }, shapes)) ?? spots[0] ?? middle
  return { x: spot.x, y: spot.y, angle: far(spot) < 0.01 ? 0 : Math.atan2(spot.x - middle.x, spot.y - middle.y) }
}

export default startSpot
