// The "stage" a room is shown on: lights and the starting camera position.
//
// Shared by the 3D view (Scene3D) and the 3D picture on each project card
// (makeThumbnail), so the picture looks exactly like the room does when the
// 3D view opens.

import * as THREE from 'three'
import { getBounds } from '../canvas/geometry.jsx'
import { WALL_HEIGHT } from './buildWalls.jsx'
import daylight from './daylight.jsx'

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

// Adds the lights to a scene and returns them: { sun, sky, ambient }. aimSun
// points them at the room later.
export const addLighting = (scene, renderer) => {
  // The furniture models use PBR materials, and shiny or metal surfaces
  // only look right when they have surroundings to reflect: a bright living
  // room with a large window (see daylight.jsx).
  scene.environment = daylight(renderer)
  scene.environmentIntensity = 0.62

  // An ambient light fills in the shadows so nothing is black, and a
  // directional light acts as the sun and is the one that casts shadows.
  // The sun is kept moderate, so walls facing it and walls facing away get
  // clearly different shades.
  const ambient = new THREE.AmbientLight('#ffffff', 0.45)
  const sun = new THREE.DirectionalLight('#fff1e0', 2.1)
  // The light of the sky, switched off here: the finished picture turns it
  // on, once from every direction (see fineRender.jsx)
  const sky = new THREE.DirectionalLight('#eef4ff', 1.35)
  sky.visible = false
  for (const [light, size] of [[sun, 2048], [sky, 1024]]) {
    light.castShadow = true
    light.shadow.mapSize.set(size, size)
    // these two stop a surface from casting striped shadows onto itself
    light.shadow.bias = -0.0005
    light.shadow.normalBias = 0.02
    scene.add(light, light.target)
  }
  scene.add(ambient)
  return { sun, sky, ambient }
}

// Puts the sun high above one corner, pointing at the middle. A sun's
// shadow is only worked out inside a box around its target, so that box
// is made large enough to hold the whole room. The sky light comes from all
// around, so its box has to be a little larger.
export const aimSun = ({ sun, sky }, { x, z, size }) => {
  sun.position.set(x + size * 0.6, size * 1.5, z + size * 0.4)
  sky.position.set(x, size * 1.5, z)
  for (const [light, reach] of [[sun, size / 2 + 2], [sky, size * 0.75 + 2]]) {
    light.target.position.set(x, 0, z)
    light.shadow.camera.left = -reach
    light.shadow.camera.right = reach
    light.shadow.camera.top = reach
    light.shadow.camera.bottom = -reach
    light.shadow.camera.far = size * 4
    light.shadow.camera.updateProjectionMatrix()
  }
}

// Looks at the room steeply from above and in front, so the camera sees
// into the rooms instead of mostly at the outside walls. Returns the point
// looked at, which the orbit controls turn around. On an upright screen, a
// phone, it stands further away, or the sides would be cut off.
export const placeCamera = (camera, { x, z, size }) => {
  const far = size * Math.max(1, 1 / camera.aspect)
  camera.position.set(x, far * 1.2, z + far * 0.8)
  const target = new THREE.Vector3(x, 1, z)
  camera.lookAt(target)
  return target
}
