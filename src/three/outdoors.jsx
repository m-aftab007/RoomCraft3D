// The world around the house in the 3D view: a paved terrace, a lawn, a sky
// with clouds and a soft haze towards the horizon, so the house stands in a
// garden instead of floating in space.
//
// It is added once, when the 3D view opens, and stays while the room is
// rebuilt. Only the editor's 3D view uses it: the project card pictures and
// the export photo show the house on its own.
//
// All pictures are painted in code, so no image files have to be downloaded.
// The sky and the slabs take a while, so they can be painted beforehand, see
// paintHouse in paintRoom.jsx.

import * as THREE from 'three'
import { clouds } from '../paint/noise.jsx'
import paint from '../paint/paint.jsx'
import { layFloor } from './floors.jsx'

const LAWN_SIZE = 1000 // metres across; the haze hides its edge long before that
const TILE = 2.4 // metres of lawn one grass picture covers
const LAWN = -0.05 // the lawn lies a little lower than the terrace
const TERRACE = 1.2 // metres of paving around everything
const HORIZON = '#dbe7ee' // the colour of the haze, the same as the sky's lowest one (paint/sky.jsx)

const REACH = 12 // no blade of grass is longer than this, in pixels

// A square of grass: a green base with thousands of short blade strokes, from
// fresh green to dry straw. It repeats across the ground without a seam,
// because every blade near an edge is drawn again on the other side.
const grassPicture = () => {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#4c6433'
  ctx.fillRect(0, 0, size, size)

  const greens = ['#3d5529', '#566f38', '#6b8246', '#475f2f', '#7f9152', '#34481f', '#9a9c62']
  ctx.lineWidth = 1.3
  ctx.lineCap = 'round'
  for (let i = 0; i < 11000; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const length = 3 + Math.random() * 7
    const lean = (Math.random() - 0.5) * 6
    ctx.strokeStyle = greens[i % greens.length]
    ctx.globalAlpha = 0.35 + Math.random() * 0.5
    const beside = [0, ...(x < REACH ? [size] : x > size - REACH ? [-size] : [])]
    const over = [0, ...(y < REACH ? [size] : y > size - REACH ? [-size] : [])]
    ctx.beginPath()
    for (const dx of beside) {
      for (const dy of over) {
        ctx.moveTo(x + dx, y + dy)
        ctx.lineTo(x + dx + lean, y + dy - length)
      }
    }
    ctx.stroke()
  }
  return canvas
}
let grassOnce = null // painted when it is needed for the first time

// Large soft patches of light and dark. One small picture repeated over a
// whole garden shows as a pattern; these patches, laid over it at another
// size, hide that.
const patchPicture = () => {
  const n = 128
  const patches = clouds(n, n, 3, 3, 4, 71)
  const data = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) data.set([patches[i] * 255, patches[i] * 255, patches[i] * 255, 255], i * 4)
  const texture = new THREE.DataTexture(data, n, n)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

// Adds the terrace, lawn, sky and haze to the scene. Returns
//   fit(view, box)  puts the lawn and the terrace around the house and moves
//                   the haze to start well past it; called again whenever
//                   the room changes, with stage.measure and getBounds
//   remove()        takes everything away again
const addOutdoors = (scene, renderer) => {
  grassOnce ??= grassPicture()
  const grass = new THREE.CanvasTexture(grassOnce)
  grass.colorSpace = THREE.SRGBColorSpace
  grass.wrapS = THREE.RepeatWrapping
  grass.wrapT = THREE.RepeatWrapping
  grass.repeat.set(LAWN_SIZE / TILE, LAWN_SIZE / TILE)
  // keeps the grass sharp when seen at a low angle, instead of a blur
  grass.anisotropy = renderer.capabilities.getMaxAnisotropy()

  const patches = patchPicture()
  const material = new THREE.MeshStandardMaterial({ map: grass, color: '#e2e0d2', roughness: 1 })
  // Far away the lawn fades into the haze. The finished picture is laid over
  // the sky (fineRender.jsx); for that it has to fade into nothing instead,
  // which is what `fade` switches on.
  const fade = { value: 0 }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.patches = { value: patches }
    shader.uniforms.fade = fade
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform sampler2D patches;\nuniform float fade;\nvoid main() {')
      .replace(
        '#include <fog_fragment>',
        `float gone = smoothstep(fogNear, fogFar, vFogDepth);
        gl_FragColor = fade > 0.5 ? gl_FragColor * (1.0 - gone) : vec4(mix(gl_FragColor.rgb, fogColor, gone), gl_FragColor.a);`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float patch1 = texture2D(patches, vMapUv * 0.071).r;
        float patch2 = texture2D(patches, vMapUv * 0.013 + 0.37).r;
        diffuseColor.rgb *= 0.62 + 0.5 * patch1 + 0.3 * patch2;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.02, 0.7), patch2 * 0.6);`
      )
  }
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(LAWN_SIZE, LAWN_SIZE), material)
  lawn.rotation.x = -Math.PI / 2 // a plane is made standing up, this lays it down
  lawn.receiveShadow = true
  scene.add(lawn)

  // light paving slabs; its top is the ground the house stands on
  const paving = new THREE.MeshStandardMaterial()
  layFloor(paving, { floorStyle: 'tiles', floorColor: '#aaa294' })
  paving.roughness = 0.92
  const terrace = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 1), paving)
  terrace.position.y = -0.1
  terrace.receiveShadow = true
  scene.add(terrace)

  const { width, height, colors } = paint('sky')
  const sky = new THREE.DataTexture(colors, width, height)
  sky.colorSpace = THREE.SRGBColorSpace
  sky.mapping = THREE.EquirectangularReflectionMapping
  sky.magFilter = sky.minFilter = THREE.LinearFilter
  sky.needsUpdate = true
  scene.background = sky
  scene.fog = Object.assign(new THREE.Fog(HORIZON), { fade })

  const fit = ({ x, z, size }, box) => {
    lawn.position.set(x, LAWN, z)
    // things fade into the haze between these two distances from the camera
    scene.fog.near = size * 3 + 20
    scene.fog.far = size * 3 + 220

    const [width, depth] = [box.maxX - box.minX + TERRACE * 2, box.maxY - box.minY + TERRACE * 2]
    terrace.geometry.dispose()
    terrace.geometry = new THREE.BoxGeometry(width, 0.2, depth)
    terrace.position.set((box.minX + box.maxX) / 2, -0.1, (box.minY + box.maxY) / 2)
    // the slabs are measured in metres
    const { position, normal, uv } = terrace.geometry.attributes
    for (let i = 0; i < uv.count; i++) {
      const flat = Math.abs(normal.getY(i)) > 0.5
      uv.setXY(i, position.getX(i) + (flat ? 0 : position.getZ(i)), flat ? position.getZ(i) : position.getY(i))
    }
  }

  const remove = () => {
    scene.remove(lawn, terrace)
    for (const each of [lawn.geometry, material, grass, patches, terrace.geometry, paving, sky]) each.dispose()
    scene.background = null
    scene.fog = null
  }
  return { fit, remove }
}

export default addOutdoors
