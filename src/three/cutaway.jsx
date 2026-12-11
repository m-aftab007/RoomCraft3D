// Cuts the walls nearest the camera down low, like a doll's house with its
// front taken off. Used only for the export photo.
//
// Seen from above at an angle, the two walls closest to the camera stand in
// front of the room and hide whatever is placed against them. Here they are
// lowered to a short strip, so their line can still be seen but the room
// behind them is open. The walls at the back stay full height and frame the
// picture.
//
// A wall counts as "near" when its middle lies on the camera's side of the
// room's middle. Every block of a wall moves together, so a wall is never
// half cut.

import * as THREE from 'three'

const LOW = 0.3 // how tall a cut wall stays, in metres

const lowerNearWalls = (room, camera, walls) => {
  if (walls.length === 0) return

  // the middle of the room, and which way the camera looks at it from
  const box = new THREE.Box3()
  for (const wall of walls) {
    box.expandByPoint(new THREE.Vector3(wall.start.x, 0, wall.start.y))
    box.expandByPoint(new THREE.Vector3(wall.end.x, 0, wall.end.y))
  }
  const middle = box.getCenter(new THREE.Vector3())
  const toCamera = new THREE.Vector2(camera.position.x - middle.x, camera.position.z - middle.z).normalize()

  const near = new Set()
  for (const wall of walls) {
    const out = new THREE.Vector2(
      (wall.start.x + wall.end.x) / 2 - middle.x,
      (wall.start.y + wall.end.y) / 2 - middle.z,
    ).normalize()
    // a small margin keeps a wall seen exactly side on at full height
    if (out.dot(toCamera) > 0.1) near.add(wall.id)
  }

  room.traverse((mesh) => {
    const block = mesh.userData.wallBlock
    if (!block || !near.has(block.wallId)) return
    // pieces above a door or window, and the glass, would float: hide them
    if (block.bottom > 0) {
      mesh.visible = false
      return
    }
    // the rest is squashed to LOW and stood back on the floor
    const top = Math.min(block.top, LOW)
    mesh.scale.y = top / block.top
    mesh.position.y = top / 2
  })
}

export default lowerNearWalls
