// Small pictures of one piece of furniture on a see-through background:
//   pictureOf  from the front, for "My Models" and the catalogue
//   topOf      from straight above, for the 2D plan
// The ones of the catalogue are made in advance and kept in
// public/thumbnails (npm run thumbnails, see tools/makeThumbnails.jsx).
//
// One hidden canvas is kept for all of them, because a browser allows only a
// handful of 3D canvases at the same time.

import * as THREE from 'three'
import { PICTURE_EDGE } from '../canvas/planPictures.jsx'
import { modelOf, recipeOf } from './buildFurniture.jsx'
import dispose from './dispose.jsx'
import createFine from './fineRender.jsx'
import { paintPiece } from './paintRoom.jsx'
import { addLighting, aimSun } from './stage.jsx'

const SIZE = 320 // shown at 160 pixels or less, so it stays sharp on every screen
const FILLED = 0.9 // of the picture's width or height, whichever is reached first
const TOP_SCALE = 260 // pixels for a metre seen from above...
const TOP_LIMITS = [128, 640] // ...but never fewer or more than this for the longest side

let studio = null
const openStudio = () => {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene()
  const lights = addLighting(scene, renderer)
  // a floor that is only seen where a shadow falls on it
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 48), new THREE.ShadowMaterial({ opacity: 0.32 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  const camera = new THREE.PerspectiveCamera(26, 1, 0.01, 100)
  const above = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 40)
  above.up.set(0, 0, -1) // the back of the piece is at the top of the picture, like in the plan
  const fine = (view) => createFine({ renderer, scene, camera: view, lights })
  return { renderer, scene, lights, floor, camera, above, front: fine(camera), top: fine(above) }
}

// A flat light on the ceiling shows nothing but its back from above
const facesDown = (piece) => recipeOf(piece)?.type === 'ceilinglight'

// Looks at the piece from the front, a little to the right and above, from
// exactly as far away as it takes to fit in. What a camera sees lies between
// four slanted planes, so for each of them the point of the piece that reaches
// out the most is looked for, and the camera steps back until all four are
// inside.
const frame = (camera, object, fromBelow) => {
  camera.position.set(0.62, fromBelow ? -0.85 : 0.45, 1)
  camera.lookAt(0, 0, 0)
  const turnBack = camera.quaternion.clone().invert()
  const slope = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * FILLED
  let [right, left, top, bottom] = [-Infinity, -Infinity, -Infinity, -Infinity]
  const point = new THREE.Vector3()
  object.updateMatrixWorld(true)
  object.traverse((mesh) => {
    if (!mesh.isMesh) return
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
      const { x, y, z } = mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld).applyQuaternion(turnBack)
      right = Math.max(right, z * slope + x)
      left = Math.max(left, z * slope - x)
      top = Math.max(top, z * slope + y)
      bottom = Math.max(bottom, z * slope - y)
    }
  })
  const back = Math.max(right + left, top + bottom) / 2 / slope
  camera.position.set((right - left) / 2, (top - bottom) / 2, back).applyQuaternion(camera.quaternion)
  camera.updateMatrixWorld()
}

// Puts the piece in the studio, takes one picture and clears up. steps is how
// soft its light gets (fineRender.jsx). Returns the picture as a data URL
// (WebP).
const take = async (piece, steps, prepare) => {
  await paintPiece(piece)
  const object = await modelOf(piece)
  studio ??= openStudio()
  studio.scene.add(object)
  aimSun(studio.lights, { x: 0, z: 0, size: Math.max(piece.width, piece.depth, piece.height, 0.5) * 1.35 })
  prepare(studio, object).finish(steps)
  const picture = studio.renderer.domElement.toDataURL('image/webp', 0.86)
  studio.scene.remove(object)
  dispose(object)
  return picture
}

const pictureOf = (piece, size = SIZE) =>
  take(piece, size > SIZE ? 120 : 24, ({ renderer, floor, camera, front }, object) => {
    renderer.setSize(size, size, false)
    frame(camera, object, facesDown(piece))
    // lamps and curtains hang in the air, a shadow under them would look odd
    floor.visible = !(piece.lift > 0)
    return front
  })

// Exactly the piece's footprint with PICTURE_EDGE around it, because some
// models reach a little past their size
export const topOf = (piece) =>
  take(piece, 16, ({ renderer, floor, above, top, lights }, object) => {
    if (facesDown(piece)) {
      object.rotation.x = Math.PI
      object.position.y = piece.height
    }
    const [wide, deep] = [piece.width + PICTURE_EDGE * 2, piece.depth + PICTURE_EDGE * 2]
    const longest = Math.max(wide, deep)
    const scale = Math.min(TOP_LIMITS[1], Math.max(TOP_LIMITS[0], longest * TOP_SCALE)) / longest
    renderer.setSize(Math.round(wide * scale), Math.round(deep * scale), false)
    Object.assign(above, { left: -wide / 2, right: wide / 2, top: deep / 2, bottom: -deep / 2 })
    above.position.set(0, piece.height + 1, 0)
    above.lookAt(0, 0, 0)
    above.updateProjectionMatrix()
    above.updateMatrixWorld()
    // The plan draws its own shadow around the piece, the same for every
    // piece however it is turned. So the sun stands almost straight above.
    floor.visible = false
    const { sun } = lights
    sun.position.set(sun.position.x * 0.45, sun.position.y, sun.position.z * -0.4)
    return top
  })

export default pictureOf
