// Plain helpers for the room animations on the landing page, shared by
// the hero (RoomDrawing.jsx) and the three steps (StepScene.jsx): where a
// piece of furniture stands, which order things are drawn in, the grid,
// and the outlines of walls, doors and windows.

import { toPoints } from './roomDrawingMath.jsx'
import furnitureCatalogue from '../../data/furniture.jsx'

// every catalogue item by id, for the sizes of the pieces
const catalogue = Object.fromEntries(
  furnitureCatalogue.flatMap((group) => group.items).map((item) => [item.id, item]),
)

// The footprint of a catalogue piece on the floor: x, y = back corner,
// w along x, d along y. A piece turned to face +x or -x lies sideways.
export const footprintOf = (item) => {
  const { width, depth } = catalogue[item.piece]
  const sideways = item.facing === '+x' || item.facing === '-x'
  const w = sideways ? depth : width
  const d = sideways ? width : depth
  return { x: item.x - w / 2, y: item.y - d / 2, w, d }
}

// how far back a piece stands: further ones are drawn first, so nearer
// ones cover them. Flat things (rugs) always go first.
export const depthOf = (item) => {
  if (item.box) return item.h < 0.05 ? -Infinity : item.x + item.w / 2 + item.y + item.d / 2
  return item.x + item.y
}

export const pictureUrl = (name) => `/landing/furniture/${name}.webp`

// grid lines every metre (solid) and every half metre (dotted)
export const GRID = []
for (let i = -7; i <= 7; i += 0.5) {
  const dotted = i % 1 !== 0
  GRID.push({ from: [i, -7], to: [i, 7], dotted })
  GRID.push({ from: [-7, i], to: [7, i], dotted })
}

// a wall's face, from height 0 to h
export const wallFace = (wall, h) =>
  toPoints([
    [...wall.a, 0],
    [...wall.b, 0],
    [...wall.b, h],
    [...wall.a, h],
  ])

// a door or window: part of a wall's face
export const openingFace = (wall, { from, to, bottom, top }) => {
  const at = (s, z) => [wall.a[0] + wall.ux * s, wall.a[1] + wall.uy * s, z]
  return toPoints([at(from, bottom), at(to, bottom), at(to, top), at(from, top)])
}
