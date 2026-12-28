// The camera for the 3D image of the export: the "perfect angle".
//
// It looks down at the room from its front-right corner, 55 degrees above
// the floor. That is steep enough to see inside over the walls, and low
// enough that walls and furniture still look like 3D objects. It is turned
// 30 degrees from straight in front, so two walls are seen at once and the
// room has depth.
//
// Then it is moved back just far enough that every corner of the room fits
// inside the picture, and sideways until the room is in the middle. The
// distance is found by halving: try one, check whether everything fits, and
// move closer or further, twenty times.

import * as THREE from 'three'
import { getBounds } from '../canvas/geometry.jsx'
import { WALL_HEIGHT } from './buildWalls.jsx'

// look: how high above the floor and how far from straight in front the
// camera stands, in degrees, and how much of the picture the room may fill
// (the rest is a margin). Returns the point the camera looks at.
const aimPhotoCamera = (camera, _view, design, { elevation = 55, turn = 30, fill = 0.88 } = {}) => {
  const [ELEVATION, TURN] = [elevation, turn].map((degrees) => (degrees * Math.PI) / 180)
  const box = getBounds(design)
  const middle = new THREE.Vector3((box.minX + box.maxX) / 2, 0, (box.minY + box.maxY) / 2)
  const direction = new THREE.Vector3(
    Math.cos(ELEVATION) * Math.sin(TURN),
    Math.sin(ELEVATION),
    Math.cos(ELEVATION) * Math.cos(TURN),
  )

  // the eight corners of a box around the whole room (the plan's y is z in
  // 3D). The walls on the camera's side are lowered (cutaway.jsx), so there
  // the box ends at the height of the furniture
  const corners = []
  for (const x of [box.minX, box.maxX]) {
    for (const z of [box.minY, box.maxY]) {
      const near = (x - middle.x) * direction.x + (z - middle.z) * direction.z > 0
      for (const y of [0, near ? WALL_HEIGHT * 0.3 : WALL_HEIGHT]) corners.push(new THREE.Vector3(x, y, z))
    }
  }

  // where the corners are in the picture: from -1 to 1 across and up
  const spread = () => {
    const points = corners.map((corner) => corner.clone().project(camera))
    const [xs, ys] = [points.map((p) => p.x), points.map((p) => p.y)]
    return { left: Math.min(...xs), right: Math.max(...xs), low: Math.min(...ys), high: Math.max(...ys) }
  }

  const right = new THREE.Vector3()
  const up = new THREE.Vector3()
  const placeAt = (distance) => {
    const target = middle.clone()
    // moving the camera changes the perspective a little, so it is done a few times
    for (let i = 0; i < 4; i++) {
      camera.position.copy(target).addScaledVector(direction, distance)
      camera.lookAt(target)
      camera.updateMatrixWorld()
      camera.updateProjectionMatrix()
      const { left, right: end, low, high } = spread()
      const half = Math.tan((camera.fov * Math.PI) / 360) * distance // half of what is seen, in metres
      camera.matrixWorld.extractBasis(right, up, new THREE.Vector3())
      target.addScaledVector(right, ((left + end) / 2) * half * camera.aspect).addScaledVector(up, ((low + high) / 2) * half)
    }
    return target
  }
  const fits = () => {
    const { left, right: end, low, high } = spread()
    return Math.max(-left, end, -low, high) <= fill
  }

  let near = 1.5
  let far = 500
  for (let i = 0; i < 20; i++) {
    const distance = (near + far) / 2
    placeAt(distance)
    if (fits()) far = distance
    else near = distance
  }
  return placeAt(far)
}

export default aimPhotoCamera
