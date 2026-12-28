// The world around the house in the 3D view: a paved terrace, a lawn, a sky
// with clouds and a soft haze towards the horizon, so the house stands in a
// garden instead of floating in space.
//
// It is added once, when the 3D view opens, and stays while the room is
// rebuilt. Only the editor's 3D view uses it: the project card pictures and
// the export photo show the house on its own.
//
// All pictures are painted here in code, so no image files have to be
// downloaded.

import * as THREE from 'three'
import { blotches, clouds } from '../maker/noise.jsx'
import { layFloor } from './floors.jsx'

const LAWN_SIZE = 1000 // metres across; the haze hides its edge long before that
const TILE = 2.4 // metres of lawn one grass picture covers
const LAWN = -0.05 // the lawn lies a little lower than the terrace
const TERRACE = 1.2 // metres of paving around everything
const HORIZON = '#dbe7ee' // the sky's lowest colour, and the colour of the haze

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

const smooth = (low, high, x) => {
  const t = Math.min(1, Math.max(0, (x - low) / (high - low)))
  return t * t * (3 - 2 * t)
}

// The sky all the way round, as a map of the world unrolled: left to right
// is the way you face, top to bottom from straight up to straight down. The
// clouds are one flat layer high above the house, so they get smaller and
// closer together towards the horizon, like real ones.
const skyPicture = () => {
  const [w, h] = [2048, 1024]
  const n = 512
  const shape = clouds(n, n, 4, 4, 5, 19)
  const cover = blotches(n, n, 3, 3, 5)
  const at = (list, u, v) => {
    const [x, y] = [((u % n) + n) % n, ((v % n) + n) % n]
    const [x0, y0] = [x | 0, y | 0]
    const [fx, fy] = [x - x0, y - y0]
    const [x1, y1] = [(x0 + 1) % n, (y0 + 1) % n]
    return (list[y0 * n + x0] * (1 - fx) + list[y0 * n + x1] * fx) * (1 - fy) + (list[y1 * n + x0] * (1 - fx) + list[y1 * n + x1] * fx) * fy
  }

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const picture = ctx.createImageData(w, h)
  const low = [219, 231, 238] // HORIZON
  const high = [92, 145, 200]
  for (let y = 0; y < h; y++) {
    const up = Math.PI / 2 - ((y + 0.5) / h) * Math.PI // how far above the horizon, as an angle
    const blue = smooth(-0.02, 0.95, up)
    const far = up > 0.02 ? 1 / Math.tan(up) : 0
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4
      let white = 0
      let shade = 0
      if (up > 0.02) {
        const turn = (x / w) * Math.PI * 2
        const [u, v] = [Math.cos(turn) * far * 95 + 40, Math.sin(turn) * far * 95 + 160]
        const thick = at(shape, u, v) * 0.72 + at(cover, u * 0.35, v * 0.35) * 0.4
        white = smooth(0.54, 0.78, thick) * smooth(0.03, 0.2, up)
        shade = smooth(0.7, 0.95, thick) * 22 // the middle of a cloud is a little grey
      }
      for (let k = 0; k < 3; k++) {
        const sky = low[k] + (high[k] - low[k]) * blue
        picture.data[p + k] = sky + (252 - shade - sky) * white * 0.92
      }
      picture.data[p + 3] = 255
    }
  }
  ctx.putImageData(picture, 0, 0)
  return canvas
}

// Adds the terrace, lawn, sky and haze to the scene. Returns
//   fit(view, box)  puts the lawn and the terrace around the house and moves
//                   the haze to start well past it; called again whenever
//                   the room changes, with stage.measure and getBounds
//   remove()        takes everything away again
const addOutdoors = (scene, renderer) => {
  const grass = new THREE.CanvasTexture(grassPicture())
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

  const sky = new THREE.CanvasTexture(skyPicture())
  sky.colorSpace = THREE.SRGBColorSpace
  sky.mapping = THREE.EquirectangularReflectionMapping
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
