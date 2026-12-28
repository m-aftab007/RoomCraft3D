// The quick stand-ins for soft light: a dark rim on the floor along every
// wall and a soft shadow under every piece of furniture.
//
// They are thin sheets just above the floor with a black that fades out. In
// the finished picture (fineRender.jsx) real soft light takes their place,
// so they are on a layer that only the quick view shows.

import * as THREE from 'three'
import { QUICK_ONLY } from './fineRender.jsx'
import { wallLength } from '../canvas/geometry.jsx'
import wallSides, { acrossRange } from '../canvas/wallSides.jsx'

const shadeMaterial = (extra) =>
  new THREE.MeshBasicMaterial({ color: '#0b0705', transparent: true, depthWrite: false, toneMapped: false, ...extra })

const RIM = 0.42 // how far the dark reaches into the room
const STEPS = 6

// one strip along a wall's foot, darkest at the wall
export const wallRims = (walls) => {
  const sides = wallSides(walls)
  const positions = []
  const colors = []
  const index = []
  for (const wall of walls) {
    const length = wallLength(wall)
    if (length === 0) continue
    const u = { x: (wall.end.x - wall.start.x) / length, y: (wall.end.y - wall.start.y) / length }
    const { side } = sides.get(wall.id)
    const across = acrossRange(side)
    const faces = [...(side <= 0 ? [[across[1], 1]] : []), ...(side >= 0 ? [[across[0], -1]] : [])]
    for (const [at, towards] of faces) {
      const first = positions.length / 3
      for (let i = 0; i <= STEPS; i++) {
        const t = i / STEPS
        const z = at + towards * t * RIM
        for (const x of [0, length]) {
          positions.push(wall.start.x + u.x * x - u.y * z, 0, wall.start.y + u.y * x + u.x * z)
          colors.push(1, 1, 1, 0.3 * (1 - t) ** 2.4)
        }
        const p = first + i * 2
        if (i < STEPS) index.push(p, p + 1, p + 2, p + 1, p + 3, p + 2)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4))
  geometry.setIndex(index)
  const mesh = new THREE.Mesh(geometry, shadeMaterial({ vertexColors: true, side: THREE.DoubleSide }))
  mesh.position.y = 0.007
  mesh.layers.set(QUICK_ONLY)
  return mesh
}

// A soft dark square, drawn once and used under every piece
let blot = null
const softSquare = () => {
  if (blot) return blot
  const n = 64
  const data = new Uint8Array(n * n * 4)
  const edge = (x) => {
    const t = Math.min(1, Math.min(x, 1 - x) / 0.24)
    return t * t * (3 - 2 * t)
  }
  for (let i = 0; i < n * n; i++) {
    const [u, v] = [((i % n) + 0.5) / n, (Math.floor(i / n) + 0.5) / n]
    data.set([255, 255, 255, 255 * edge(u) * edge(v)], i * 4)
  }
  blot = new THREE.DataTexture(data, n, n)
  blot.magFilter = blot.minFilter = THREE.LinearFilter
  blot.needsUpdate = true
  return blot
}

// The shadow under a piece that stands on the floor; null for anything that
// hangs, or lies flat like a rug
export const contactShade = ({ width, depth, height, lift = 0 }) => {
  if (lift > 0.02 || height < 0.08) return null
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width + 0.22, depth + 0.22), shadeMaterial({ map: softSquare(), opacity: 0.4 }))
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0.0145 // just above a rug
  mesh.layers.set(QUICK_ONLY)
  return mesh
}
