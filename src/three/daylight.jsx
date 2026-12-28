// What shiny things see when they look around.
//
// A tap, a mirror or a glazed pot mostly shows its surroundings, and Three.js
// takes those from an "environment". The ready-made one is a dark studio, in
// which steel turns nearly black. This one is a bright living room: light
// walls, a wooden floor, one large window on the left, a smaller one on the
// right and a warm lamp, so metal looks like metal in a home.

import * as THREE from 'three'

// a glowing surface; strength above 1 makes it a light
const glow = (color, strength = 1) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide })

const panel = (scene, [w, h], at, turn, material) => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material)
  mesh.position.set(...at)
  mesh.rotation.set(...turn)
  scene.add(mesh)
}

const buildSurroundings = () => {
  const scene = new THREE.Scene()
  const quarter = Math.PI / 2
  const wall = glow('#d9d4c9', 0.62)
  panel(scene, [12, 12], [0, -2, 0], [-quarter, 0, 0], glow('#c4b199', 0.8)) // floor, lit by the windows
  panel(scene, [12, 12], [0, 4, 0], [quarter, 0, 0], glow('#f3f0ea', 0.95)) // ceiling
  panel(scene, [12, 6], [0, 1, -6], [0, 0, 0], wall)
  panel(scene, [12, 6], [0, 1, 6], [0, Math.PI, 0], glow('#cfc8bb', 0.5))
  panel(scene, [12, 6], [-6, 1, 0], [0, quarter, 0], wall)
  panel(scene, [12, 6], [6, 1, 0], [0, -quarter, 0], glow('#d2cbc0', 0.5))

  // the windows, each made of panes with bars between them
  const day = glow('#f2f7ff', 9)
  for (const z of [-2.2, -0.4, 1.4]) for (const y of [0.2, 2]) panel(scene, [1.6, 1.6], [-5.9, y, z], [0, quarter, 0], day)
  for (const x of [-1, 0.7]) panel(scene, [1.5, 2.6], [x + 2.4, 1.2, -5.9], [0, 0, 0], glow('#eef4ff', 4))
  // soft light from the ceiling and a warm lamp in the corner
  panel(scene, [3.4, 1.2], [1, 3.9, 1], [quarter, 0, 0], glow('#fff3df', 5))
  panel(scene, [0.9, 0.9], [5.6, 0.6, 3], [0, -quarter, 0], glow('#ffcf8f', 9))
  return scene
}

// Returns the environment texture for a renderer's scene. Whoever asked for
// it has to dispose of it.
const daylight = (renderer) => {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const surroundings = buildSurroundings()
  const { texture } = pmrem.fromScene(surroundings, 0.015)
  pmrem.dispose()
  surroundings.traverse((object) => {
    if (!object.isMesh) return
    object.geometry.dispose()
    object.material.dispose()
  })
  return texture
}

export default daylight
