// Measurements and small maths helpers for the 2D plan.
//
// Nothing in this file touches React or the canvas. The functions take plain
// points, walls and furniture and return plain values, so they are easy to
// test and the 3D view can reuse them later.
//
// Everything here is in metres. The user sees feet: the grid and the
// snapping are set in feet below, and lib/units.jsx does the converting.

import { feet, inches } from '../lib/units.jsx'

// At 100% zoom one foot is about 49 pixels, so a usual 12 x 10 ft room
// fills the screen comfortably.
export const PIXELS_PER_METRE = 160
export const GRID = inches(1) // corners snap to every inch: 12' 1", 12' 2" ...
export const WALL_THICKNESS = inches(4.5) // grows outward from the drawn line, see wallSides.jsx
export const GRID_LINE = feet(1) // a grid line every foot...
export const MAJOR_EVERY = 5 // ...and a brighter one every 5 feet
export const OPENING_WIDTH = { door: feet(3), window: feet(4) }

// Decimal numbers are not stored exactly (0.1 + 0.2 is 0.30000000000000004),
// so "does it fit" checks allow this tiny amount of slack.
const SLACK = 1e-9

// moves a value to the nearest grid line
export const snap = (value) => Math.round(value / GRID) * GRID

export const samePoint = (a, b) => a.x === b.x && a.y === b.y

export const wallLength = (wall) =>
  Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y)

// the point that lies `offset` metres along the wall from its start
export const pointOnWall = (wall, offset) => {
  const t = offset / wallLength(wall)
  return {
    x: wall.start.x + (wall.end.x - wall.start.x) * t,
    y: wall.start.y + (wall.end.y - wall.start.y) * t,
  }
}

// Describes a point the way the wall "sees" it:
//   along   how far it is from the wall's start, measured along the wall
//   across  how far it is to the side. The sign tells which side.
// (ux, uy) is the wall's direction with length 1. The dot product with it
// gives `along`, the cross product gives `across`.
const toWallSpace = (point, wall) => {
  const length = wallLength(wall)
  const ux = (wall.end.x - wall.start.x) / length
  const uy = (wall.end.y - wall.start.y) / length
  const px = point.x - wall.start.x
  const py = point.y - wall.start.y
  return { along: px * ux + py * uy, across: ux * py - uy * px }
}

// The nearest wall within `reach` metres of a point, or null.
// Also tells where on the wall (offset) and on which side the point is.
export const findWallAt = (point, walls, reach) => {
  let best = null
  for (const wall of walls) {
    const { along, across } = toWallSpace(point, wall)
    // the closest spot on the wall, kept between its two ends
    const offset = Math.min(Math.max(along, 0), wallLength(wall))
    const distance = Math.hypot(along - offset, across)

    if (distance <= reach && (!best || distance < best.distance)) {
      best = { wall, offset, distance, side: across >= 0 ? 1 : -1 }
    }
  }
  return best
}

// Is there room on the wall for an opening of this width at this offset?
// It has to stay between the wall's ends and must not touch another door or
// window. ignoreId is the opening being moved, which may overlap itself.
const openingFits = (wall, offset, width, openings, ignoreId) => {
  const half = width / 2
  if (offset - half < -SLACK || offset + half > wallLength(wall) + SLACK) return false

  // two openings overlap when their middles are closer than half of each width added up
  return openings.every(
    (o) =>
      o.wallId !== wall.id ||
      o.id === ignoreId ||
      Math.abs(o.offset - offset) >= (o.width + width) / 2 - SLACK
  )
}

// the offset nearest to `along` that keeps the whole opening on the wall
const clampOffset = (wall, along, width) =>
  Math.min(Math.max(snap(along), width / 2), wallLength(wall) - width / 2)

// smallest and largest door or window a user can make with the width buttons
export const OPENING_LIMITS = {
  door: { min: feet(2), max: feet(6) },
  window: { min: feet(1), max: feet(12) },
}

// The same door or window made `width` wide, keeping its middle where it is
// when there is room, or moved along the wall just enough to stay on it.
// Returns { offset, width }, or null when it does not fit (the wall is too
// short, another opening is in the way, or the size is outside the limits).
export const resizedOpening = (opening, width, walls, openings) => {
  const { min, max } = OPENING_LIMITS[opening.type]
  if (width < min - SLACK || width > max + SLACK) return null
  const wall = walls.find((w) => w.id === opening.wallId)
  if (!wall || width > wallLength(wall) + SLACK) return null
  const offset = Math.min(Math.max(opening.offset, width / 2), wallLength(wall) - width / 2)
  return openingFits(wall, offset, width, openings, opening.id) ? { offset, width } : null
}

// Works out where a door or window would go for a mouse position.
// Returns the opening (without an id) or null when there is no wall nearby,
// the wall is too short, or another opening is in the way.
export const placeOpening = (type, point, walls, openings) => {
  const hit = findWallAt(point, walls, 0.5)
  if (!hit) return null

  const width = OPENING_WIDTH[type]
  const offset = clampOffset(hit.wall, hit.offset, width)
  if (!openingFits(hit.wall, offset, width, openings)) return null

  // side is the side of the wall the mouse is on, the door swings open that way
  return { type, wallId: hit.wall.id, offset, width, side: hit.side }
}

// Where an existing door or window ends up when it is dragged to `point`.
// It can only slide along its own wall. Returns the new offset, or null if
// another opening is in the way, in which case it should stay where it is.
export const slideOpening = (opening, point, walls, openings) => {
  const wall = walls.find((w) => w.id === opening.wallId)
  const offset = clampOffset(wall, toWallSpace(point, wall).along, opening.width)
  return openingFits(wall, offset, opening.width, openings, opening.id) ? offset : null
}

// The wall corner within `reach` metres of a point, or null.
export const findCornerAt = (point, walls, reach) => {
  for (const wall of walls) {
    for (const corner of [wall.start, wall.end]) {
      if (Math.hypot(point.x - corner.x, point.y - corner.y) <= reach) return corner
    }
  }
  return null
}

// May the corner at `from` be moved to `to`? Every wall that ends at `from`
// moves with it, which is what keeps a closed room closed.
export const canMoveCorner = (from, to, walls, openings) => {
  // Landing on another corner is refused: the two would sit on the same
  // point and move as one from then on, with no way to pull them apart.
  // This also rules out a wall with no length.
  if (walls.some((wall) => samePoint(wall.start, to) || samePoint(wall.end, to))) return false

  return walls.every((wall) => {
    const movesStart = samePoint(wall.start, from)
    const movesEnd = samePoint(wall.end, from)
    if (!movesStart && !movesEnd) return true

    // the wall may not get shorter than its doors and windows need
    const start = movesStart ? to : wall.start
    const end = movesEnd ? to : wall.end
    const length = Math.hypot(end.x - start.x, end.y - start.y)
    return openings.every(
      (o) => o.wallId !== wall.id || o.offset + o.width / 2 <= length + SLACK
    )
  })
}

// Is the point on a door or window? The area is larger than the opening
// itself so it is easy to click: a band around the gap in the wall, and for
// a door also the square its swing covers.
const isOnOpening = (point, wall, opening) => {
  const { along, across } = toWallSpace(point, wall)
  if (Math.abs(along - opening.offset) > opening.width / 2 + 0.1) return false
  if (Math.abs(across) <= 0.2) return true

  const onSwingSide = across * opening.side > 0
  return opening.type === 'door' && onSwingSide && Math.abs(across) <= opening.width + 0.1
}

// The furniture in the order it is seen from above: rugs at the bottom, a
// television on its unit, lamps on top. Used for drawing and for clicking.
const topOf = (piece) => (piece.lift || 0) + (piece.height || 0.8)
export const fromBelow = (furniture) => [...furniture].sort((a, b) => topOf(a) - topOf(b))

// Is the point inside a piece of furniture? The point is turned back by the
// piece's rotation first, after that it is a plain rectangle check.
// A picture on the wall is very thin, so it can be hit a little beside it.
// Of a fan or lamp at the ceiling only the middle counts, so that the table
// below it can still be picked up.
const isOnFurniture = (point, piece) => {
  const angle = (-piece.rotation * Math.PI) / 180
  const dx = point.x - piece.x
  const dy = point.y - piece.y
  const x = dx * Math.cos(angle) - dy * Math.sin(angle)
  const y = dx * Math.sin(angle) + dy * Math.cos(angle)
  const part = piece.lift > 1.5 && piece.depth > 0.3 ? 0.3 : 1
  return Math.abs(x) <= (piece.width / 2) * part && Math.abs(y) <= Math.max((piece.depth / 2) * part, 0.07)
}

// The id of whatever is under the mouse, or null.
// The order matters: furniture is checked first, then doors and windows,
// and walls last, because the smaller things sit on top of the bigger ones.
export const findItemAt = (point, { walls, openings, furniture }) => {
  // what is drawn on top is found first, so look from the end of the list
  const piece = fromBelow(furniture).findLast((p) => isOnFurniture(point, p))
  if (piece) return piece.id

  const opening = openings.find((o) =>
    isOnOpening(point, walls.find((wall) => wall.id === o.wallId), o)
  )
  if (opening) return opening.id

  const hit = findWallAt(point, walls, 0.2)
  return hit ? hit.wall.id : null
}

// Would a person standing at `point` be inside a wall? Used by the walk mode
// of the 3D view. body is how much space the person needs around them.
// An open doorway is the one place where being on a wall's line is allowed.
export const isInsideWall = (point, walls, openings, body) =>
  walls.some((wall) => {
    const { along, across } = toWallSpace(point, wall)
    const offset = Math.min(Math.max(along, 0), wallLength(wall))
    if (Math.hypot(along - offset, across) > body) return false

    // 0.1 keeps the person off the door frame
    const inDoorway = openings.some(
      (o) =>
        o.type === 'door' && !o.closed && o.wallId === wall.id && Math.abs(along - o.offset) <= o.width / 2 - 0.1
    )
    return !inDoorway
  })

// The door closest to somebody at `point`, or undefined when none is in reach
export const doorInReach = (point, walls, openings, reach) => {
  let best
  for (const door of openings) {
    const wall = door.type === 'door' && walls.find((w) => w.id === door.wallId)
    if (!wall) continue
    const middle = pointOnWall(wall, door.offset)
    const far = Math.hypot(point.x - middle.x, point.y - middle.y)
    if (far <= reach && far < (best?.far ?? Infinity)) best = { door, far }
  }
  return best?.door
}

// Is somebody standing in this doorway?
export const standsIn = (point, walls, door) => {
  const { along, across } = toWallSpace(point, walls.find((w) => w.id === door.wallId))
  return Math.abs(across) < 0.35 && Math.abs(along - door.offset) < door.width / 2
}

// The smallest rectangle that contains the whole room, used for the PNG
// export and for aiming the 3D camera.
export const getBounds = ({ walls, furniture }) => {
  const xs = []
  const ys = []
  for (const wall of walls) {
    xs.push(wall.start.x, wall.end.x)
    ys.push(wall.start.y, wall.end.y)
  }
  for (const piece of furniture) {
    // how far a turned rectangle reaches to the side, and up and down
    const angle = (piece.rotation * Math.PI) / 180
    const [cos, sin] = [Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle))]
    const halfX = (cos * piece.width + sin * piece.depth) / 2
    const halfY = (sin * piece.width + cos * piece.depth) / 2
    xs.push(piece.x - halfX, piece.x + halfX)
    ys.push(piece.y - halfY, piece.y + halfY)
  }

  // an empty room still exports as an 8 by 6 metre sheet
  if (xs.length === 0) return { minX: -4, maxX: 4, minY: -3, maxY: 3 }
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  }
}
