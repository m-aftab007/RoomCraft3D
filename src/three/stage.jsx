// The "stage" a room is shown on: lights and the starting camera position.
//
// Shared by the 3D view (Scene3D) and the 3D picture on each project card
// (makeThumbnail), so the picture looks exactly like the room does when the
// 3D view opens.

import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { getBounds } from '../canvas/geometry.jsx'
import { WALL_HEIGHT } from './buildWalls.jsx'

// The middle of the room and the length of its longer side. A small room
// counts as at least twice the wall height, so the camera stays far enough
// back to see over the walls into it.
export const measure = (room) => {
  const box = getBounds(room)
  return {
    x: (box.minX + box.maxX) / 2,
    z: (box.minY + box.maxY) / 2,
    size: Math.max(box.maxX - box.minX, box.maxY - box.minY, WALL_HEIGHT * 2),
  }
}

// Adds the lights to a scene and returns the sun, which aimSun points later.
export const addLighting = (scene, renderer) => {
  // The furniture models use PBR materials, and shiny or metal surfaces
  // only look right when they have surroundings to reflect. RoomEnvironment
  // is a simple ready-made studio that Three.js turns into that reflection.
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment()).texture
  scene.environmentIntensity = 0.3
  pmrem.dispose()

  // An ambient light fills in the shadows so nothing is black, and a
  // directional light acts as the sun and is the one that casts shadows.
  // The sun is kept moderate, so walls facing it and walls facing away get
  // clearly different shades.
  scene.add(new THREE.AmbientLight('#ffffff', 0.4))
  const sun = new THREE.DirectionalLight('#fff4e5', 2)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  // these two stop a surface from casting striped shadows onto itself
  sun.shadow.bias = -0.0005
  sun.shadow.normalBias = 0.02
  scene.add(sun, sun.target)
  return sun
}

// Puts the sun high above one corner, pointing at the middle. A sun's
// shadow is only worked out inside a box around its target, so that box
// is made large enough to hold the whole room.
export const aimSun = (sun, { x, z, size }) => {
  sun.position.set(x + size * 0.6, size * 1.5, z + size * 0.4)
  sun.target.position.set(x, 0, z)
  const reach = size / 2 + 2
  sun.shadow.camera.left = -reach
  sun.shadow.camera.right = reach
  sun.shadow.camera.top = reach
  sun.shadow.camera.bottom = -reach
  sun.shadow.camera.far = size * 4
  sun.shadow.camera.updateProjectionMatrix()
}

// Looks at the room steeply from above and in front, so the camera sees
// into the rooms instead of mostly at the outside walls. Returns the point
// looked at, which the orbit controls turn around.
export const placeCamera = (camera, { x, z, size }) => {
  camera.position.set(x, size * 1.2, z + size * 0.8)
  const target = new THREE.Vector3(x, 1, z)
  camera.lookAt(target)
  return target
}
