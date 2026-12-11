// The camera for the 3D image of the export: the "perfect angle".
//
// It looks down at the room from its front-right corner, 55 degrees above
// the floor. That is steep enough to see inside over the walls, and low
// enough that walls and furniture still look like 3D objects. It is turned
// 30 degrees from straight in front, so two walls are seen at once and the
// room has depth.
//
// Then it is moved back just far enough that every corner of the room, from
// the floor up to the top of the walls, fits inside the picture. That is
// found by halving: try a distance, check whether everything fits, and move
// closer or further, twenty times.

import * as THREE from 'three'
import { getBounds } from '../canvas/geometry.jsx'
import { WALL_HEIGHT } from './buildWalls.jsx'

const ELEVATION = (55 * Math.PI) / 180
const TURN = (30 * Math.PI) / 180
const FILL = 0.88 // how much of the picture the room may fill, leaving a margin

const aimPhotoCamera = (camera, _view, design) => {
  const box = getBounds(design)

  // the eight corners of a box around the whole room (the plan's y is z in 3D)
  const corners = []
  for (const x of [box.minX, box.maxX]) {
    for (const z of [box.minY, box.maxY]) {
      for (const y of [0, WALL_HEIGHT]) corners.push(new THREE.Vector3(x, y, z))
    }
  }

  // look at a point a little above the middle of the floor
  const target = new THREE.Vector3((box.minX + box.maxX) / 2, WALL_HEIGHT * 0.3, (box.minY + box.maxY) / 2)
  const direction = new THREE.Vector3(
    Math.cos(ELEVATION) * Math.sin(TURN),
    Math.sin(ELEVATION),
    Math.cos(ELEVATION) * Math.cos(TURN),
  )

  const placeAt = (distance) => {
    camera.position.copy(target).addScaledVector(direction, distance)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
  }
  // true if every corner lands inside the picture's margin
  const fits = () =>
    corners.every((corner) => {
      const p = corner.clone().project(camera)
      return Math.abs(p.x) <= FILL && Math.abs(p.y) <= FILL && p.z < 1
    })

  let near = 0.5
  let far = 500
  for (let i = 0; i < 20; i++) {
    const middle = (near + far) / 2
    placeAt(middle)
    if (fits()) far = middle
    else near = middle
  }
  placeAt(far)
}

export default aimPhotoCamera
