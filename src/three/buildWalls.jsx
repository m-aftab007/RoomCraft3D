// Builds the 3D walls, with real gaps for doors and windows.
//
// The plan's x and y become x and z in 3D, because in Three.js the y axis
// points up. Sizes stay in metres, so no numbers have to be converted.
// The heights below are written in feet, the way rooms are built in
// Pakistan: 10 ft ceilings. A wall stands on the outer side of the line the
// user drew, so the room keeps the size it was drawn (see wallSides.jsx).

import * as THREE from 'three'
import { WALL_THICKNESS, wallLength } from '../canvas/geometry.jsx'
import wallSides, { acrossRange } from '../canvas/wallSides.jsx'
import { feet } from '../lib/units.jsx'
import buildTrim from './buildTrim.jsx'

export const WALL_HEIGHT = feet(10)
const DOOR_HEIGHT = feet(7)
const WINDOW_BOTTOM = feet(3)
const WINDOW_TOP = feet(7)

// A wall with a door or window in it is not one box. It is cut into solid
// blocks around the openings: the wall before each opening, the piece above
// a door, the pieces below and above a window, and the wall after the last
// opening. Each block is { from, to, bottom, top }, with from and to
// measured along the wall and bottom and top measured from the floor.
// side says how far the wall reaches past its corners (wallSides.jsx).
const wallBlocks = (wall, openings, side) => {
  const blocks = []
  let from = -side.extendStart

  const onThisWall = openings
    .filter((o) => o.wallId === wall.id)
    .sort((a, b) => a.offset - b.offset)

  for (const opening of onThisWall) {
    const left = opening.offset - opening.width / 2
    const right = opening.offset + opening.width / 2

    blocks.push({ from, to: left, bottom: 0, top: WALL_HEIGHT })
    // the pieces above and below reach 2 mm into the wall beside them:
    // boxes that only touch show a thin line of light in between
    const across = { from: left - 0.002, to: right + 0.002 }
    if (opening.type === 'door') {
      blocks.push({ ...across, bottom: DOOR_HEIGHT, top: WALL_HEIGHT })
    } else {
      blocks.push({ ...across, bottom: 0, top: WINDOW_BOTTOM })
      blocks.push({ ...across, bottom: WINDOW_TOP, top: WALL_HEIGHT })
    }
    from = right
  }

  blocks.push({ from, to: wallLength(wall) + side.extendEnd, bottom: 0, top: WALL_HEIGHT })
  // an opening right at the wall's end would leave a block with no length
  return blocks.filter((block) => block.to > block.from)
}

// Makes a box for one block and stands it along the wall's line. across
// moves its middle sideways off the line (to the wall's n side, see
// wallSides.jsx), which puts the thickness outside the room.
const boxOnWall = (wall, block, thickness, material, across = 0) => {
  const length = wallLength(wall)
  const ux = (wall.end.x - wall.start.x) / length
  const uy = (wall.end.y - wall.start.y) / length
  const middle = (block.from + block.to) / 2

  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(block.to - block.from, block.top - block.bottom, thickness),
    material
  )
  // a box is placed by its centre
  mesh.position.set(
    wall.start.x + ux * middle - uy * across,
    (block.bottom + block.top) / 2,
    wall.start.y + uy * middle + ux * across
  )
  // The box is made lying along x, then turned to the wall's direction. The
  // minus is there because the plan's y axis points down the screen.
  mesh.rotation.y = -Math.atan2(uy, ux)
  return mesh
}

// wallMaterial is made by buildRoom, so the wall colour can later be changed
// in one place without building the walls again. topMaterial is for the
// top of the walls: a little darker than the walls, so the outline of every
// room is easy to read from above.
const buildWalls = (walls, openings, wallMaterial, topMaterial) => {
  const group = new THREE.Group()
  const sides = wallSides(walls)
  // the middle of a wall's thickness, measured from its line
  const middleOf = (wall) => {
    const [a0, a1] = acrossRange(sides.get(wall.id).side)
    return (a0 + a1) / 2
  }

  // A box can have one material per side, in the order +x, -x, +y (top),
  // -y (bottom), +z, -z. Only the top gets the darker one.
  const materials = [wallMaterial, wallMaterial, topMaterial, wallMaterial, wallMaterial, wallMaterial]

  // clear glass is mostly seen by what it reflects
  const glassMaterial = new THREE.MeshStandardMaterial({
    color: '#dff0ee',
    transparent: true,
    opacity: 0.2,
    roughness: 0.04,
    metalness: 0.1,
    depthWrite: false,
  })

  for (const wall of walls) {
    if (wallLength(wall) === 0) continue
    for (const block of wallBlocks(wall, openings, sides.get(wall.id))) {
      const mesh = boxOnWall(wall, block, WALL_THICKNESS, materials, middleOf(wall))
      mesh.castShadow = true
      mesh.receiveShadow = true
      // remembered so the near walls can be lowered (cutaway.jsx)
      mesh.userData.wallBlock = { wallId: wall.id, bottom: block.bottom, top: block.top }
      group.add(mesh)
    }
  }

  // a thin sheet of glass in every window
  for (const opening of openings) {
    if (opening.type !== 'window') continue
    const wall = walls.find((w) => w.id === opening.wallId)
    const pane = {
      from: opening.offset - opening.width / 2,
      to: opening.offset + opening.width / 2,
      bottom: WINDOW_BOTTOM,
      top: WINDOW_TOP,
    }
    const glass = boxOnWall(wall, pane, 0.008, glassMaterial, middleOf(wall))
    glass.userData.wallBlock = { wallId: wall.id, top: WINDOW_TOP, whole: true }
    group.add(glass)
  }

  // skirting boards, doors and window frames
  group.add(buildTrim(walls, openings, { door: DOOR_HEIGHT, windowBottom: WINDOW_BOTTOM, windowTop: WINDOW_TOP }))
  return group
}

export default buildWalls
