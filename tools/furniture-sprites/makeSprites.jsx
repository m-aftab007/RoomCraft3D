// Renders a picture of every catalogue piece the landing page animation
// uses (src/components/landing/roomDrawingRooms.jsx), from exactly the
// animation's isometric angle, with a see-through background.
//
// Each picture comes with its anchor: the pixel where the middle of the
// piece's footprint, on the floor, lands. The animation puts that pixel on
// the piece's place in the room, so the picture sits where the piece
// stands.
//
// The results are left in window.sprites for save.mjs to write to disk,
// and are also shown on the page to check them by eye.

import * as THREE from 'three'
import rooms, { spriteName } from '../../src/components/landing/roomDrawingRooms.jsx'
import furniture from '../../src/data/furniture.jsx'
import loadModel, { fitModel } from '../../src/three/loadModel.jsx'
import { addLighting, aimSun } from '../../src/three/stage.jsx'
import { SCALE } from '../../src/components/landing/roomDrawingMath.jsx'

// Pictures are made at twice the animation's size, so they stay sharp on
// high resolution screens. In the isometric view a metre along any axis
// is shortened to sqrt(2/3) of a metre, so this many pixels per camera
// unit gives SCALE * 2 pixels per metre in the picture.
const PIXELS = (SCALE * 2) / Math.sqrt(2 / 3)

// how many degrees to turn a piece so its front points the given way
// (a model's front faces +z, which is +y on the floor plan)
const TURNS = { '+y': 0, '+x': 90, '-y': 180, '-x': -90 }

// every catalogue item by id
const catalogue = Object.fromEntries(furniture.flatMap((group) => group.items).map((item) => [item.id, item]))

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
renderer.setClearColor(0x000000, 0)
renderer.toneMapping = THREE.ACESFilmicToneMapping

// the same lights as the editor's 3D view
const scene = new THREE.Scene()
const lights = addLighting(scene, renderer)
aimSun(lights, { x: 0, z: 0, size: 4 })

// the isometric camera: looking down from the corner where x, y and z are
// all large, which is the view the animation draws
const camera = new THREE.OrthographicCamera()
camera.position.set(10, 10, 10)
camera.lookAt(0, 0, 0)
camera.near = 0.1
camera.far = 100
camera.updateMatrixWorld()

const render = async (item) => {
  const piece = catalogue[item.piece]
  const template = await loadModel(piece.model)
  const model = fitModel(template, piece)
  const holder = new THREE.Group()
  holder.rotation.y = (TURNS[item.facing] * Math.PI) / 180
  holder.add(model)
  scene.add(holder)
  holder.updateMatrixWorld(true)

  // the picture's edges: the model's corners as the camera sees them
  const box = new THREE.Box3().setFromObject(holder, true)
  let left = Infinity
  let right = -Infinity
  let bottom = Infinity
  let top = -Infinity
  for (const x of [box.min.x, box.max.x]) {
    for (const y of [box.min.y, box.max.y]) {
      for (const z of [box.min.z, box.max.z]) {
        const p = new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse)
        left = Math.min(left, p.x)
        right = Math.max(right, p.x)
        bottom = Math.min(bottom, p.y)
        top = Math.max(top, p.y)
      }
    }
  }
  const width = Math.ceil((right - left) * PIXELS) + 4
  const height = Math.ceil((top - bottom) * PIXELS) + 4
  left -= 2 / PIXELS
  top += 2 / PIXELS
  camera.left = left
  camera.right = left + width / PIXELS
  camera.top = top
  camera.bottom = top - height / PIXELS
  camera.updateProjectionMatrix()

  renderer.setSize(width, height, false)
  renderer.render(scene, camera)
  const dataUrl = renderer.domElement.toDataURL('image/webp', 0.9)
  scene.remove(holder)

  // the camera looks at (0, 0, 0), the middle of the footprint on the
  // floor, so that point is at (0, 0) in the camera's view
  return {
    name: spriteName(item),
    dataUrl,
    // sizes in the animation's units (half the picture's pixels)
    width: width / 2,
    height: height / 2,
    anchorX: (-left * PIXELS) / 2,
    anchorY: (top * PIXELS) / 2,
  }
}

const run = async () => {
  // each piece and direction once, even if a room uses it twice
  const wanted = new Map()
  for (const room of rooms) {
    for (const item of room.furniture) {
      if (item.piece) wanted.set(spriteName(item), item)
    }
  }

  const sprites = []
  for (const item of wanted.values()) {
    const sprite = await render(item)
    sprites.push(sprite)
    const img = document.createElement('img')
    img.src = sprite.dataUrl
    img.title = sprite.name
    img.style.margin = '8px'
    document.getElementById('pictures').append(img)
  }
  window.sprites = sprites
  document.getElementById('status').textContent = `Done: ${sprites.length} pictures`
}

run().catch((error) => {
  window.spritesError = String(error)
  document.getElementById('status').textContent = 'Failed: ' + error
})
