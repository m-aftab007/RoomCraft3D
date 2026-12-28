// Takes the walls nearest the camera down low, like a doll's house with its
// front off, so everything inside can be seen.
//
// Used by the 3D view while the camera goes round the room ("See inside"),
// by the pictures on the project cards and by the export photo. Seen from
// above at an angle, the walls closest to the camera stand in front of the
// room and hide whatever is placed against them. Here they are lowered to a
// short strip, so their line can still be seen but the room behind them is
// open. The walls at the back stay full height and frame the picture.
//
// A wall counts as "near" when its middle lies on the camera's side of the
// room's middle.

import * as THREE from 'three'
import { WALL_HEIGHT } from './buildWalls.jsx'

const LOW = 0.3 // how tall a lowered wall stays, in metres

// the ids of the walls between the camera and the room
export const nearWalls = (camera, walls) => {
  const near = new Set()
  if (walls.length === 0) return near

  // the middle of the room, and which way the camera looks at it from
  const box = new THREE.Box2()
  for (const { start, end } of walls) {
    box.expandByPoint(new THREE.Vector2(start.x, start.y))
    box.expandByPoint(new THREE.Vector2(end.x, end.y))
  }
  const middle = box.getCenter(new THREE.Vector2())
  const toCamera = new THREE.Vector2(camera.position.x, camera.position.z).sub(middle).normalize()

  for (const wall of walls) {
    const out = new THREE.Vector2((wall.start.x + wall.end.x) / 2, (wall.start.y + wall.end.y) / 2).sub(middle).normalize()
    // a small margin keeps a wall seen exactly side on at full height
    if (out.dot(toCamera) > 0.1) near.add(wall.id)
  }
  return near
}

// Walls do not jump, they glide. `down` remembers for every wall id how far
// down it is, from 0 (full height) to 1 (low). This moves each wall one step
// closer to where it should be and returns true while any is still moving.
export const moveWalls = (down, walls, near, step = 1) => {
  let moving = false
  for (const { id } of walls) {
    const goal = near.has(id) ? 1 : 0
    const now = down.get(id) ?? 0
    const next = goal > now ? Math.min(goal, now + step) : Math.max(goal, now - step)
    down.set(id, next)
    if (next !== goal) moving = true
  }
  return moving
}

// how high a wall stands at the moment
export const heightNow = (down, wallId) => {
  const t = down.get(wallId) ?? 0
  return WALL_HEIGHT + (LOW - WALL_HEIGHT) * t * t * (3 - 2 * t)
}

// Cuts everything that belongs to a wall off at the wall's height. Parts
// marked "whole" (doors, window frames, a picture on the wall) are never cut
// through: they are there or they are not. grown is for walls that are only
// just coming out of the ground: 0 is nothing yet, 1 their whole height.
const lowerWalls = (room, down, grown = 1) => {
  room.traverse((object) => {
    const block = object.userData.wallBlock
    if (!block) return
    const height = heightNow(down, block.wallId) * grown
    if (block.whole) {
      object.visible = height >= block.top
      return
    }
    const top = Math.min(block.top, height)
    object.visible = top > block.bottom
    if (!object.visible) return
    object.scale.y = (top - block.bottom) / (block.top - block.bottom)
    object.position.y = (top + block.bottom) / 2
  })
}

export default lowerWalls
