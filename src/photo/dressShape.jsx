// Turns a sorted shape into finished furniture: every colour group becomes
// its own part with a real material, like in the models we build ourselves.
//
// The shape from the 3D service is one lump of small triangles with slightly
// wavy surfaces. So first the waves are ironed out, edges stay sharp, the
// pattern of the material is laid on in its real size, and the soft shadows
// between the parts are added.

import * as THREE from 'three'
import { buildMaterial, patternSize } from '../maker/materials.jsx'
import softShade from '../maker/softShade.jsx'
import cutLine from './cutLine.jsx'

const CREASE = Math.cos((40 * Math.PI) / 180) // sharper edges than this stay visible

// Moves every point a little towards its neighbours and then a little less
// back again ("Taubin smoothing"). Waves disappear, the size stays. Points on
// a sharp edge hardly move.
const iron = (position, index, { links }, rounds = 4) => {
  const count = position.length / 3
  // how sharp it is around every point
  const [sharp, all] = [new Float32Array(count), new Float32Array(count)]
  for (let f = 0; f < links.length; f++) {
    for (const [, smooth, length] of links[f]) {
      for (let i = 0; i < 3; i++) {
        sharp[index[f * 3 + i]] += length * (1 - smooth)
        all[index[f * 3 + i]] += length
      }
    }
  }
  const calm = sharp.map((value, p) => Math.max(0.1, 1 - (value / (all[p] || 1)) * 2.2))
  let now = position
  for (let round = 0; round < rounds * 2; round++) {
    const step = round % 2 ? -0.53 : 0.5
    const sum = new Float32Array(count * 3)
    const n = new Uint16Array(count)
    for (let t = 0; t < index.length; t += 3) {
      for (let i = 0; i < 3; i++) {
        const [p, q] = [index[t + i], index[t + ((i + 1) % 3)]]
        for (let k = 0; k < 3; k++) sum[p * 3 + k] += now[q * 3 + k]
        n[p]++
      }
    }
    const next = new Float32Array(now)
    for (let p = 0; p < count; p++) {
      if (!n[p]) continue
      for (let k = 0; k < 3; k++) next[p * 3 + k] += (sum[p * 3 + k] / n[p] - now[p * 3 + k]) * step * calm[p]
    }
    now = next
  }
  return now
}

// The direction every corner of every triangle faces: the average of the
// triangles around that point, but not across a sharp edge
const cornerNormals = (position, index) => {
  const faces = index.length / 3
  const facing = new Float32Array(faces * 3) // as long as the triangle is large
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  const around = Array.from({ length: position.length / 3 }, () => [])
  for (let f = 0; f < faces; f++) {
    a.fromArray(position, index[f * 3] * 3)
    b.fromArray(position, index[f * 3 + 1] * 3).sub(a)
    c.fromArray(position, index[f * 3 + 2] * 3).sub(a)
    b.cross(c).toArray(facing, f * 3)
    for (let i = 0; i < 3; i++) around[index[f * 3 + i]].push(f)
  }
  const long = Float32Array.from({ length: faces }, (_, f) => Math.hypot(facing[f * 3], facing[f * 3 + 1], facing[f * 3 + 2]) || 1e-12)
  const out = new Float32Array(faces * 9)
  for (let f = 0; f < faces; f++) {
    c.fromArray(facing, f * 3).divideScalar(long[f])
    for (let i = 0; i < 3; i++) {
      a.set(0, 0, 0)
      for (const g of around[index[f * 3 + i]]) {
        if (c.dot(b.fromArray(facing, g * 3)) >= CREASE * long[g]) a.add(b)
      }
      a.normalize().toArray(out, (f * 3 + i) * 3)
    }
  }
  return out
}

// For every patch the direction in which its part is longest here. A chair
// frame is one part, but the grain runs down its legs and along its rails.
const grainOf = ({ faces, areas, middles, patch, patches, owner }) => {
  const [area, middle, group] = [new Float32Array(patches), new Float32Array(patches * 3), new Int16Array(patches)]
  for (let f = 0; f < faces; f++) {
    area[patch[f]] += areas[f]
    group[patch[f]] = owner[f]
    for (let k = 0; k < 3; k++) middle[patch[f] * 3 + k] += middles[f * 3 + k] * areas[f]
  }
  for (let p = 0; p < patches; p++) for (let k = 0; k < 3; k++) middle[p * 3 + k] /= area[p] || 1
  const NEAR = 0.14
  return Uint8Array.from({ length: patches }, (_, p) => {
    const spread = [0, 0, 0]
    for (let q = 0; q < patches; q++) {
      if (group[q] !== group[p]) continue
      const way = [0, 1, 2].map((k) => middle[q * 3 + k] - middle[p * 3 + k])
      if (Math.hypot(...way) < NEAR) for (let k = 0; k < 3; k++) spread[k] += way[k] ** 2 * area[q]
    }
    return spread.indexOf(Math.max(...spread))
  })
}

// surface: from sortFaces. looks: for every colour group { name, material,
// color }. height: how high the piece is, in metres. Returns a THREE.Group
// standing on the floor.
const dressShape = (shape, surface, looks, height) => {
  const index = shape.index.array
  const { faces, patch, links } = surface
  const position = iron(shape.attributes.position.array, index, surface)
  const box = new THREE.Box3().setFromArray(position)
  const scale = height / (box.max.y - box.min.y)
  for (let i = 0; i < position.length; i += 3) {
    position[i] = (position[i] - (box.min.x + box.max.x) / 2) * scale
    position[i + 1] = (position[i + 1] - box.min.y) * scale
    position[i + 2] = (position[i + 2] - (box.min.z + box.max.z) / 2) * scale
  }
  const cut = cutLine({ position, index, normals: cornerNormals(position, index), owner: surface.owner, links, count: looks.length })
  const grain = grainOf(surface)

  // From which side the pattern is laid on: front, side or top. The
  // neighbours are asked too, so it does not change with every triangle.
  const side = new Uint8Array(faces)
  for (let f = 0; f < faces; f++) {
    const sum = [0, 0, 0]
    for (const g of [f, f, ...links[f].map(([other]) => other)]) for (let k = 0; k < 3; k++) sum[k] += surface.normals[g * 3 + k]
    const size = sum.map(Math.abs)
    side[f] = size.indexOf(Math.max(...size))
  }

  const parts = looks.map((look, k) => {
    const [across, down] = patternSize(look.material)
    const known = new Map()
    const out = { position: [], normal: [], uv: [], index: [] }
    for (let t = 0; t < cut.owner.length; t++) {
      if (cut.owner[t] !== k) continue
      const f = cut.from[t]
      const [first, second] = [0, 1, 2].filter((axis) => axis !== side[f])
      const [u, v] = second === grain[patch[f]] ? [second, first] : [first, second]
      for (let i = 0; i < 3; i++) {
        const at = cut.index[t * 3 + i] * 3
        const n = cut.normals.slice((t * 3 + i) * 3, (t * 3 + i) * 3 + 3)
        const key = `${at} ${u}${v} ${n.map((value) => Math.round(value * 50)).join()}`
        if (!known.has(key)) {
          known.set(key, out.position.length / 3)
          out.position.push(cut.position[at], cut.position[at + 1], cut.position[at + 2])
          out.normal.push(...n)
          out.uv.push(cut.position[at + u] / across, cut.position[at + v] / down)
        }
        out.index.push(known.get(key))
      }
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(out.position, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(out.normal, 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2))
    geometry.setAttribute('shade', new THREE.Float32BufferAttribute(new Float32Array(out.position.length / 3).fill(1), 1))
    geometry.setIndex(out.index)
    return { look, geometry }
  }).filter(({ geometry }) => geometry.index.count > 0)

  softShade(
    parts.map(({ geometry }) => geometry),
    { solid: parts.map(({ look }) => look.material !== 'glass'), shiny: parts.map(({ look }) => ['metal', 'chrome', 'mirror'].includes(look.material)) },
    THREE
  )
  const piece = new THREE.Group()
  for (const { look, geometry } of parts) {
    const material = buildMaterial(look)
    material.name = look.name
    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = look.name
    mesh.castShadow = mesh.receiveShadow = true
    piece.add(mesh)
  }
  return piece
}

export default dressShape
