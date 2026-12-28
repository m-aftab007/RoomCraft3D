// Takes one picture of a room with Three.js, away from the page.
//
// It builds the room in a scene of its own on a canvas that is never shown,
// lets `aim` place the camera, takes the picture with `capture` and throws
// everything away again. Used for the small picture on each project card
// (makeThumbnail) and for the large 3D image of the export (exportZip).
//
//   width, height  the picture's size in CSS pixels
//   pixelRatio     how many real pixels per CSS pixel
//   background     a colour, or null for a see-through background
//   aim            (camera, view, design) => places the camera
//   capture        (canvas) => the picture, for example a data URL or a
//                  Blob; it may return a promise
//   tightFloor     the floor ends at the walls (see buildRoom)
//   cutaway        cut the walls in front of the camera down low, so the
//                  picture shows everything inside (see cutaway.jsx)
//   steps          how fine the soft light is worked out (fineRender.jsx)

import * as THREE from 'three'
import buildRoom, { disposeRoom } from './buildRoom.jsx'
import loadModel from './loadModel.jsx'
import paintRoom from './paintRoom.jsx'
import lowerWalls, { moveWalls, nearWalls } from './cutaway.jsx'
import { measure, addLighting, aimSun } from './stage.jsx'
import createFine from './fineRender.jsx'

const renderRoom = async (design, { width, height, pixelRatio = 1, background = null, aim, capture, tightFloor = false, cutaway = false, steps = 64 }) => {
  const { walls, openings, furniture, wallColor, floorColor, floorStyle } = design

  // Download every model first. loadModel keeps them, so buildRoom gets the
  // same finished downloads and does not draw plain boxes in their place.
  // allSettled: a model that fails to load just stays a box.
  const models = furniture.filter((piece) => piece.model).map((piece) => loadModel(piece.model))
  await Promise.allSettled([paintRoom(design), ...models])

  // preserveDrawingBuffer keeps the picture on the canvas after it is drawn,
  // so capture can still read it when it works in the background (toBlob)
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: !background, preserveDrawingBuffer: true })
  renderer.setPixelRatio(pixelRatio)
  renderer.setSize(width, height, false)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  if (background) renderer.setClearColor(background)

  const scene = new THREE.Scene()
  const lights = addLighting(scene, renderer)
  const room = buildRoom({ walls, openings, furniture, wallColor, floorColor, floorStyle, tightFloor }, () => {})
  scene.add(room)
  const view = measure({ walls, furniture })
  aimSun(lights, view)

  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 500)
  aim(camera, view, design)
  if (cutaway) {
    const down = new Map()
    moveWalls(down, walls, nearWalls(camera, walls))
    lowerWalls(room, down)
  }

  // buildRoom swaps each box for its model a moment after the model's
  // download has finished. They all have, so one short wait is enough.
  await new Promise((resolve) => setTimeout(resolve, 0))

  const fine = createFine({ renderer, scene, camera, lights, steps })
  fine.finish()
  const picture = await capture(renderer.domElement)

  // give the graphics memory back, this canvas is not needed any more
  fine.dispose()
  disposeRoom(room)
  scene.environment.dispose()
  renderer.dispose()
  renderer.forceContextLoss()

  return picture
}

export default renderRoom
