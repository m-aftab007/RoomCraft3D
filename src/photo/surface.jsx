// What the colouring has to know about the surface of a shape: which
// triangles touch, where it has sharp edges, which part mirrors which, and
// how it falls apart into small smooth patches.

import * as THREE from 'three'

const SOFT = 0.42 // radians: edges flatter than this are felt as smooth

// links[f] lists [other triangle, how smoothly they join (0 to 1), length of
// the edge between them]
const readSurface = (shape) => {
  const index = shape.index.array
  const { position } = shape.attributes
  const faces = index.length / 3
  const [normals, middles, areas] = [new Float32Array(faces * 3), new Float32Array(faces * 3), new Float32Array(faces)]
  const [a, b, c, u, v] = Array.from({ length: 5 }, () => new THREE.Vector3())
  for (let f = 0; f < faces; f++) {
    a.fromBufferAttribute(position, index[f * 3])
    b.fromBufferAttribute(position, index[f * 3 + 1])
    c.fromBufferAttribute(position, index[f * 3 + 2])
    u.subVectors(b, a).cross(v.subVectors(c, a))
    areas[f] = u.length() / 2
    u.normalize().toArray(normals, f * 3)
    a.add(b).add(c).divideScalar(3).toArray(middles, f * 3)
  }

  const open = new Map()
  const links = Array.from({ length: faces }, () => [])
  for (let f = 0; f < faces; f++) {
    for (let i = 0; i < 3; i++) {
      const [p, q] = [index[f * 3 + i], index[f * 3 + ((i + 1) % 3)]]
      const key = Math.min(p, q) * position.count + Math.max(p, q)
      const other = open.get(key)
      if (other === undefined) {
        open.set(key, f)
        continue
      }
      const [n, m] = [f * 3, other * 3]
      const turn = normals[n] * normals[m] + normals[n + 1] * normals[m + 1] + normals[n + 2] * normals[m + 2]
      let angle = Math.acos(Math.min(1, Math.max(-1, turn)))
      // a groove: the triangles lean towards each other. Two materials nearly
      // always meet in one, so it separates more than an outer edge does.
      const lean = (middles[m] - middles[n]) * normals[n] + (middles[m + 1] - middles[n + 1]) * normals[n + 1] + (middles[m + 2] - middles[n + 2]) * normals[n + 2]
      if (lean > 0) angle *= 1.5
      const smooth = Math.exp(-((angle / SOFT) ** 2))
      const length = a.fromBufferAttribute(position, p).distanceTo(b.fromBufferAttribute(position, q))
      links[f].push([other, smooth, length])
      links[other].push([f, smooth, length])
    }
  }
  return { faces, normals, middles, areas, links, mirror: findMirror(faces, normals, middles) }
}

// For every triangle the one on the other side of the furniture, or -1.
// null if the left and the right side are different, like on a corner sofa.
const findMirror = (faces, normals, middles) => {
  const CELL = 0.025
  const grid = new Map()
  const key = (x, y, z) => (Math.round(x / CELL) + 100) * 40000 + (Math.round(y / CELL) + 100) * 200 + Math.round(z / CELL) + 100
  for (let f = 0; f < faces; f++) {
    const at = key(middles[f * 3], middles[f * 3 + 1], middles[f * 3 + 2])
    if (!grid.has(at)) grid.set(at, [])
    grid.get(at).push(f)
  }
  const mirror = new Int32Array(faces).fill(-1)
  let found = 0
  for (let f = 0; f < faces; f++) {
    const [x, y, z] = [-middles[f * 3], middles[f * 3 + 1], middles[f * 3 + 2]]
    let least = 0.03
    for (let i = 0; i < 27; i++) {
      const list = grid.get(key(x + ((i % 3) - 1) * CELL, y + ((((i / 3) | 0) % 3) - 1) * CELL, z + (((i / 9) | 0) - 1) * CELL))
      for (const g of list || []) {
        const facing = -normals[f * 3] * normals[g * 3] + normals[f * 3 + 1] * normals[g * 3 + 1] + normals[f * 3 + 2] * normals[g * 3 + 2]
        if (facing < 0.6) continue
        const off = Math.hypot(middles[g * 3] - x, middles[g * 3 + 1] - y, middles[g * 3 + 2] - z)
        if (off < least) [mirror[f], least] = [g, off]
      }
    }
    if (mirror[f] >= 0) found++
  }
  return found > faces * 0.8 ? mirror : null
}

// Labels grow over the surface from their starts, all at the same speed, but
// it takes them long to get over a sharp edge. So where two of them meet is
// usually an edge or a groove.
//   starts  [[triangle, label], ...]
//   bend    how long a sharp edge holds them up, as a length
// Returns the label of every triangle, -1 for loose crumbs nobody reached.
export const spread = ({ faces, middles, links }, starts, bend) => {
  const label = new Int32Array(faces).fill(-1)
  const cost = new Float32Array(faces).fill(Infinity)
  // the ways to go next, the shortest first (a "heap")
  const heap = []
  const push = (entry) => {
    heap.push(entry)
    for (let i = heap.length - 1; i > 0; ) {
      const up = (i - 1) >> 1
      if (heap[up][0] <= heap[i][0]) break
      ;[heap[up], heap[i]] = [heap[i], heap[up]]
      i = up
    }
  }
  const pop = () => {
    const top = heap[0]
    const last = heap.pop()
    if (heap.length) {
      heap[0] = last
      for (let i = 0; ; ) {
        const [l, r] = [i * 2 + 1, i * 2 + 2]
        let small = i
        if (l < heap.length && heap[l][0] < heap[small][0]) small = l
        if (r < heap.length && heap[r][0] < heap[small][0]) small = r
        if (small === i) break
        ;[heap[small], heap[i]] = [heap[i], heap[small]]
        i = small
      }
    }
    return top
  }
  for (const [f, name] of starts) {
    cost[f] = 0
    push([0, f, name])
  }
  while (heap.length) {
    const [value, f, name] = pop()
    if (label[f] >= 0) continue
    label[f] = name
    for (const [other, smooth] of links[f]) {
      if (label[other] >= 0) continue
      const way = Math.hypot(middles[f * 3] - middles[other * 3], middles[f * 3 + 1] - middles[other * 3 + 1], middles[f * 3 + 2] - middles[other * 3 + 2])
      const total = value + way + (1 - smooth) * bend
      if (total < cost[other]) {
        cost[other] = total
        push([total, other, name])
      }
    }
  }
  return label
}

// Cuts the surface into about `count` small smooth patches
export const makePatches = (surface, count = 700) => {
  const { faces, middles, normals, areas } = surface
  const step = Math.sqrt(areas.reduce((sum, area) => sum + area, 0) / count)
  const seeds = new Map()
  for (let f = 0; f < faces; f++) {
    const at = [0, 1, 2].map((i) => Math.round(middles[f * 3 + i] / step)).concat([0, 1, 2].map((i) => Math.round(normals[f * 3 + i]))).join()
    if (!seeds.has(at)) seeds.set(at, f)
  }
  const patch = spread(surface, [...seeds.values()].map((f, i) => [f, i]), step * 1.6)
  let patches = seeds.size
  for (let f = 0; f < faces; f++) if (patch[f] < 0) patch[f] = patches++
  return { patch, patches }
}

export default readSurface
