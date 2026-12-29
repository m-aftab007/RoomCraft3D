// The soft patch of light around a lamp, on the ceiling or the wall it is
// fixed to. Without it a lamp that is on looks like a white plate.
//
// It is a picture of light laid over the surface, not a light: a graphics
// card can only handle a few real ones, and a room can have a dozen lamps.

import * as THREE from 'three'
import { completeRecipe } from '../maker/recipe.jsx'
import { QUICK_ONLY } from './fineRender.jsx'

const OFF = 0.004 // metres in front of the surface

// light that fades out from the middle, drawn once for all lamps
let patch = null
const softCircle = () => {
  if (patch) return patch
  const n = 96
  const data = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const far = Math.min(1, Math.hypot(((i % n) + 0.5) / n - 0.5, (Math.floor(i / n) + 0.5) / n - 0.5) * 2)
    data.set([255, 255, 255, 255 * (1 - far) ** 2 * (1 + far)], i * 4)
  }
  patch = new THREE.DataTexture(data, n, n)
  patch.magFilter = patch.minFilter = THREE.LinearFilter
  patch.needsUpdate = true
  return patch
}

// The patches of each kind: how wide and high, how far up from the middle of
// the lamp, and how strong
const patches = {
  ceilinglight: ({ width, depth }, { style }) => (style === 'spot' ? [[0.75, 0.75, 0, 0.3]] : [[width + 1.3, depth + 1.3, 0, 0.55]]),
  tubelight: ({ width }) => [[width + 0.7, 0.85, 0, 0.5]],
  walllight: ({ height }, { style }) =>
    style === 'updown'
      ? [[0.5, 0.95, height / 2 + 0.06, 0.75], [0.5, 0.95, -height / 2 - 0.06, 0.75]]
      : [[0.95, 0.95, style === 'globe' ? height * 0.18 : -height * 0.2, 0.55]],
}

// Returns the light around a piece, or null when it is not such a lamp
const lampGlow = (recipe, piece) => {
  if (!patches[recipe?.type]) return null
  const { options, parts } = completeRecipe(recipe)
  const glow = new THREE.Group()
  for (const [wide, high, up, strength] of patches[recipe.type](piece, options)) {
    const light = new THREE.MeshBasicMaterial({ map: softCircle(), color: parts.shade.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), light)
    if (recipe.type === 'ceilinglight') {
      mesh.rotation.x = Math.PI / 2 // seen from below only
      mesh.position.y = piece.height - OFF
    } else mesh.position.set(0, piece.height / 2 + up, -piece.depth / 2 + OFF)
    mesh.raycast = () => {} // a click goes through it
    // The quick picture adds it to finished colours, the fine one to the light
    // itself, where the same amount shows much less (fineRender.jsx)
    mesh.onBeforeRender = (renderer, scene, camera) => {
      light.opacity = strength * (camera.layers.isEnabled(QUICK_ONLY) ? 0.24 : 1.5)
    }
    glow.add(mesh)
  }
  return glow
}

export default lampGlow
