// Repairs the shape from the 3D service.
//
// Cushions and backs often come as a thin wall. Where its two sides get too
// close they have grown together, which leaves small tears: tiny tunnels from
// one side to the other that look like dark scratches. And making the shape
// simpler has folded some triangles over. Both are put right here, before
// anything else looks at the surface.

import * as THREE from 'three'

// ---------- tears ----------

const WIDEST = 0.07 // a tear is never larger than this; the piece is 1 long

// True if the spots lie all around the middle, seen along the direction n
const allAround = (spots, middle, n) => {
  if (spots.length < 4) return false
  const across = new THREE.Vector3(Math.abs(n.x) < 0.8 ? 1 : 0, Math.abs(n.x) < 0.8 ? 0 : 1, 0).cross(n).normalize()
  const down = new THREE.Vector3().crossVectors(n, across)
  const angles = spots.map((spot) => {
    const way = spot.clone().sub(middle)
    return Math.atan2(way.dot(down), way.dot(across))
  }).sort((p, q) => p - q)
  return angles.every((angle, i) => (i + 1 < angles.length ? angles[i + 1] - angle : angles[0] + Math.PI * 2 - angle) < 2.2)
}

// Finds the walls of the tunnels: triangles that reach from one side of the
// wall to the other. They are taken out, and the two holes that leaves are
// closed. The edge of a thin board looks the same, but there the wall does
// not go on all around.
const closeTears = (points, index) => {
  const count = points.length / 3
  const faces = index.length / 3
  const point = (p) => new THREE.Vector3().fromArray(points, p * 3)
  const facing = Array.from({ length: faces }, () => new THREE.Vector3())
  const middle = Array.from({ length: faces }, () => new THREE.Vector3())
  const around = Array.from({ length: count }, () => [])
  const corners = (f) => [index[f * 3], index[f * 3 + 1], index[f * 3 + 2]]
  for (let f = 0; f < faces; f++) {
    const [a, b, c] = corners(f).map(point)
    middle[f].copy(a).add(b).add(c).divideScalar(3)
    facing[f].crossVectors(b.sub(a), c.sub(a))
    for (const p of corners(f)) around[p].push(f)
  }
  // the direction of the surface at every point, 0 where there is none
  const way = around.map((list) => {
    const sum = new THREE.Vector3()
    let area = 0
    for (const f of list) {
      sum.add(facing[f])
      area += facing[f].length()
    }
    return sum.length() < area * 0.45 ? sum.set(0, 0, 0) : sum.normalize()
  })
  const across = Uint8Array.from({ length: faces }, (_, f) => {
    const [a, b, c] = corners(f).map((p) => way[p])
    return Math.min(a.dot(b), b.dot(c), c.dot(a)) < -0.2 || (!a.lengthSq() && !b.lengthSq() && !c.lengthSq()) ? 1 : 0
  })

  const gone = new Uint8Array(faces)
  const [morePoints, moreFaces] = [[], []]
  const done = new Uint8Array(faces)
  for (let start = 0; start < faces; start++) {
    if (!across[start] || done[start]) continue
    const tunnel = [start]
    done[start] = 1
    for (let i = 0; i < tunnel.length; i++) {
      for (const p of corners(tunnel[i])) {
        for (const f of around[p]) {
          if (done[f] || !across[f]) continue
          done[f] = 1
          tunnel.push(f)
        }
      }
    }
    const box = new THREE.Box3().setFromPoints(tunnel.flatMap(corners).map(point))
    if (box.getSize(new THREE.Vector3()).length() > WIDEST) continue

    // the sound triangles around it, a few steps far
    const near = new Set(tunnel)
    let edge = tunnel
    for (let step = 0; step < 3; step++) {
      edge = [...new Set(edge.flatMap(corners).flatMap((p) => around[p]))].filter((f) => !near.has(f))
      for (const f of edge) near.add(f)
    }
    const sound = [...near].filter((f) => !across[f])
    if (!sound.length) continue
    const n = facing[sound.reduce((best, f) => (facing[f].lengthSq() > facing[best].lengthSq() ? f : best))].clone().normalize()
    const center = box.getCenter(new THREE.Vector3())
    const sides = [1, -1].map((sign) => sound.filter((f) => facing[f].dot(n) * sign > 0.5 * facing[f].length()).map((f) => middle[f]))
    if (!sides.every((spots) => allAround(spots, center, n))) continue

    // out with it, and a small fan of triangles over each of the two holes
    for (const f of tunnel) gone[f] = 1
    const rim = tunnel.flatMap((f) => {
      const [a, b, c] = corners(f)
      return [[a, b], [b, c], [c, a]]
    })
    const inner = new Set(rim.map(([p, q]) => p + ' ' + q))
    const open = rim.filter(([p, q]) => !inner.has(q + ' ' + p))
    while (open.length) {
      const hole = [open.pop()]
      const ring = new Set(hole[0])
      for (let found = true; found; ) {
        found = false
        for (let i = open.length - 1; i >= 0; i--) {
          if (!ring.has(open[i][0]) && !ring.has(open[i][1])) continue
          for (const p of open[i]) ring.add(p)
          hole.push(open.splice(i, 1)[0])
          found = true
        }
      }
      const at = count + morePoints.length / 3
      const sum = [...ring].reduce((all, p) => all.add(point(p)), new THREE.Vector3()).divideScalar(ring.size)
      morePoints.push(sum.x, sum.y, sum.z)
      for (const [p, q] of hole) moreFaces.push(p, q, at)
    }
  }
  const kept = []
  for (let f = 0; f < faces; f++) if (!gone[f]) kept.push(...corners(f))
  return { points: Float32Array.from([...points, ...morePoints]), index: kept.concat(moreFaces) }
}

// ---------- folded triangles ----------

// Making a shape simpler leaves a few hundred triangles behind that are
// folded over or stand across their surroundings, and each shows as a dark
// scratch or a tiny hole. Where everything around such a triangle agrees on
// another direction, its corners are pulled to the middle of their
// neighbours until it lies flat again.
const unfold = (position, index) => {
  const count = position.length / 3
  for (let round = 0; round < 12; round++) {
    // the direction of every triangle, as long as the triangle is large
    const facing = new Float32Array(index.length)
    let around = new Float32Array(count * 4) // per point: direction and area
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3]
      const [ux, uy, uz] = [position[b] - position[a], position[b + 1] - position[a + 1], position[b + 2] - position[a + 2]]
      const [vx, vy, vz] = [position[c] - position[a], position[c + 1] - position[a + 1], position[c + 2] - position[a + 2]]
      facing[t] = uy * vz - uz * vy
      facing[t + 1] = uz * vx - ux * vz
      facing[t + 2] = ux * vy - uy * vx
      const area = Math.hypot(facing[t], facing[t + 1], facing[t + 2])
      for (let i = 0; i < 3; i++) {
        const p = index[t + i] * 4
        for (let k = 0; k < 3; k++) around[p + k] += facing[t + k]
        around[p + 3] += area
      }
    }
    // everybody asks the neighbours, twice, to look a little further
    for (let far = 0; far < 2; far++) {
      const next = new Float32Array(around)
      for (let t = 0; t < index.length; t += 3) {
        for (let i = 0; i < 3; i++) {
          const [p, q] = [index[t + i] * 4, index[t + ((i + 1) % 3)] * 4]
          for (let k = 0; k < 4; k++) {
            next[p + k] += around[q + k] * 0.5
            next[q + k] += around[p + k] * 0.5
          }
        }
      }
      around = next
    }
    const wrong = new Uint8Array(count)
    let found = 0
    for (let t = 0; t < index.length; t += 3) {
      const sum = [0, 0, 0, 0]
      for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) sum[k] += around[index[t + i] * 4 + k]
      const [long, area] = [Math.hypot(sum[0], sum[1], sum[2]), Math.hypot(facing[t], facing[t + 1], facing[t + 2])]
      if (long < sum[3] * 0.8) continue // a real edge, or a thin round part
      if (facing[t] * sum[0] + facing[t + 1] * sum[1] + facing[t + 2] * sum[2] > 0.5 * area * long) continue
      for (let i = 0; i < 3; i++) wrong[index[t + i]] = 1
      found++
    }
    if (!found) break
    const middle = new Float32Array(count * 4)
    for (let t = 0; t < index.length; t += 3) {
      for (let i = 0; i < 3; i++) {
        const p = index[t + i]
        if (!wrong[p]) continue
        const q = index[t + ((i + 1) % 3)] * 3
        for (let k = 0; k < 3; k++) middle[p * 4 + k] += position[q + k]
        middle[p * 4 + 3]++
      }
    }
    for (let p = 0; p < count; p++) if (wrong[p]) for (let k = 0; k < 3; k++) position[p * 3 + k] += (middle[p * 4 + k] / middle[p * 4 + 3] - position[p * 3 + k]) * 0.8
  }
}

const cleanShape = (shape) => {
  const { points, index } = closeTears(shape.attributes.position.array, shape.index.array)
  unfold(points, index)
  const clean = new THREE.BufferGeometry()
  clean.setAttribute('position', new THREE.BufferAttribute(points, 3))
  clean.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1))
  clean.computeBoundingBox()
  shape.dispose()
  return clean
}

export default cleanShape
