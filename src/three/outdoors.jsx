// The world around the house in the 3D view: grass ground, a sky and a soft
// haze towards the horizon, so the house stands in a garden instead of
// floating in space.
//
// It is added once, when the 3D view opens, and stays while the room is
// rebuilt. Only the editor's 3D view uses it: the project card pictures and
// the export photo show the house on its own.
//
// Both pictures are painted on a canvas here in code (CanvasTexture), so no
// image files have to be downloaded.

import * as THREE from 'three'

const GROUND_SIZE = 1000 // metres across; the haze hides its edge long before that
const TILE = 2 // metres of ground one grass picture covers
const SKY_TOP = '#5d9bd6'
const HORIZON = '#d8e8f2' // the sky's lowest colour, and the colour of the haze

// A square of grass: a green base with thousands of short blade strokes in
// lighter and darker greens. It repeats across the ground without a seam,
// because every blade near an edge is drawn again on the other side.
const grassPicture = () => {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#4f7d33'
  ctx.fillRect(0, 0, size, size)

  const greens = ['#3f6b28', '#5a8a3a', '#6b9a45', '#476f2c', '#7aa64f', '#365e22']
  ctx.lineWidth = 1.4
  ctx.lineCap = 'round'
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const length = 4 + Math.random() * 7
    const lean = (Math.random() - 0.5) * 4
    ctx.strokeStyle = greens[i % greens.length]
    ctx.globalAlpha = 0.5 + Math.random() * 0.5
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        ctx.beginPath()
        ctx.moveTo(x + dx, y + dy)
        ctx.lineTo(x + dx + lean, y + dy - length)
        ctx.stroke()
      }
    }
  }
  return canvas
}

// The sky: light blue at the top of the screen fading to the haze colour at
// the bottom, where it meets the ground.
const skyPicture = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 2
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  const gradient = ctx.createLinearGradient(0, 0, 0, 256)
  gradient.addColorStop(0, SKY_TOP)
  gradient.addColorStop(0.75, '#a9cbe8')
  gradient.addColorStop(1, HORIZON)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 2, 256)
  return canvas
}

// Adds the ground, sky and haze to the scene. Returns
//   fit(measure)  centres the ground on the house and moves the haze to start
//                 well past it; called again whenever the room changes, with
//                 the room's middle and size from stage.measure
//   remove()      takes everything away again
const addOutdoors = (scene, renderer) => {
  const grass = new THREE.CanvasTexture(grassPicture())
  grass.colorSpace = THREE.SRGBColorSpace
  grass.wrapS = THREE.RepeatWrapping
  grass.wrapT = THREE.RepeatWrapping
  grass.repeat.set(GROUND_SIZE / TILE, GROUND_SIZE / TILE)
  // keeps the grass sharp when seen at a low angle, instead of a blur
  grass.anisotropy = renderer.capabilities.getMaxAnisotropy()

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE),
    // a light grey tint calms the green a little in strong sunlight
    new THREE.MeshStandardMaterial({ map: grass, color: '#d6dccf', roughness: 1 }),
  )
  ground.rotation.x = -Math.PI / 2 // a plane is made standing up, this lays it down
  ground.receiveShadow = true // the room floors sit 5 mm above it (buildRoom)
  scene.add(ground)

  const sky = new THREE.CanvasTexture(skyPicture())
  sky.colorSpace = THREE.SRGBColorSpace
  scene.background = sky
  scene.fog = new THREE.Fog(HORIZON)

  const fit = ({ x, z, size }) => {
    ground.position.set(x, 0, z)
    // things fade into the haze between these two distances from the camera
    scene.fog.near = size * 3 + 20
    scene.fog.far = size * 3 + 220
  }

  const remove = () => {
    scene.remove(ground)
    ground.geometry.dispose()
    ground.material.dispose()
    grass.dispose()
    sky.dispose()
    scene.background = null
    scene.fog = null
  }
  return { fit, remove }
}

export default addOutdoors
