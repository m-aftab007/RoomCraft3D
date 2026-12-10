// A small 3D picture of the room for the project's card on My Projects.
//
// It builds the room in a scene of its own on a canvas that is never put on
// the page, takes one picture from the same angle the 3D view opens with,
// and throws everything away again. The background is left see-through, so
// the card's own colour shows behind the room in both themes.
//
// WebP at medium quality keeps the picture to a few tens of kilobytes, small
// enough to store in the projects table as text.
//
// It returns null for a room with nothing in it: the card then shows its
// "empty project" message instead of a picture of nothing.

import * as THREE from 'three'
import buildRoom, { disposeRoom } from './buildRoom.jsx'
import loadModel from './loadModel.jsx'
import { measure, addLighting, aimSun, placeCamera } from './stage.jsx'

const WIDTH = 480
const HEIGHT = 300

const makeThumbnail = async ({ walls, openings, furniture, wallColor, floorColor }) => {
  if (walls.length === 0 && furniture.length === 0) return null

  // Download every model first. loadModel keeps them, so buildRoom gets the
  // same finished downloads and does not draw plain boxes in their place.
  // allSettled: a model that fails to load just stays a box.
  const models = furniture.filter((piece) => piece.model).map((piece) => loadModel(piece.model))
  await Promise.allSettled(models)

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  // sharp on high resolution screens, but never more than twice the size
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(WIDTH, HEIGHT, false)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap

  const scene = new THREE.Scene()
  const sun = addLighting(scene, renderer)
  const room = buildRoom({ walls, openings, furniture, wallColor, floorColor }, () => {})
  scene.add(room)
  const view = measure({ walls, furniture })
  aimSun(sun, view)

  const camera = new THREE.PerspectiveCamera(50, WIDTH / HEIGHT, 0.1, 200)
  placeCamera(camera, view)

  // buildRoom swaps each box for its model a moment after the model's
  // download has finished. They all have, so one short wait is enough.
  await new Promise((resolve) => setTimeout(resolve, 0))

  renderer.render(scene, camera)
  const picture = renderer.domElement.toDataURL('image/webp', 0.7)

  // give the graphics memory back, this canvas is not needed any more
  disposeRoom(room)
  scene.environment.dispose()
  renderer.dispose()
  renderer.forceContextLoss()

  return picture
}

export default makeThumbnail
