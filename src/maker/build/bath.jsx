// Bathroom pieces. They are all glazed ceramic, so the shapes are soft and
// the edges wide.

import { bar, board, disc, mould, slab, softProfile, tube, turned } from '../shapes.jsx'
import { addTap } from './kitchen.jsx'

// An egg shaped outline: round at the front, flatter towards the wall
const egg = (w, d) =>
  Array.from({ length: 44 }, (_, i) => {
    const a = (i / 44) * Math.PI * 2
    const [c, s] = [Math.cos(a), Math.sin(a)]
    return [(c * w) / 2, (s < 0 ? -(Math.abs(s) ** 0.62) : s) * (d / 2)]
  })

// Stacks outlines on top of each other and joins them, like a potter:
// rings are [height, width, depth, how far to the front]
const potted = (rings) => {
  const n = 44
  const shape = slab(egg(1, 1), 1, 0.1) // borrowed for its net of triangles
  const count = shape.attributes.position.count
  const levels = (count - 2) / n
  return mould(shape, [1, 1, 1], () => {}) && relevel(shape, rings, n, levels)
}

const relevel = (shape, rings, n, levels) => {
  const { position } = shape.attributes
  // the slab has 6 rings; spread them over the wanted heights
  const at = (t) => {
    const k = Math.min(rings.length - 1.001, t * (rings.length - 1))
    const [a, b] = [rings[Math.floor(k)], rings[Math.floor(k) + 1]]
    const m = k - Math.floor(k)
    return a.map((v, i) => v + (b[i] - v) * m)
  }
  for (let level = 0; level < levels; level++) {
    const [y, w, d, shift] = at(level / (levels - 1))
    egg(w, d).forEach(([x, z], i) => position.setXYZ(1 + level * n + i, x, y, z + shift))
  }
  position.setXYZ(0, 0, rings[0][0], rings[0][3])
  position.setXYZ(position.count - 1, 0, rings.at(-1)[0], rings.at(-1)[3])
  shape.deleteAttribute('shade')
  return shape
}

export const buildToilet = (kit, { width: W, depth: D, height: H }) => {
  const bowl = D - 0.17
  const z = D / 2 - bowl / 2
  kit.add('body', potted([[0, W * 0.62, bowl * 0.72, z - 0.05], [0.06, W * 0.58, bowl * 0.68, z - 0.05], [0.18, W * 0.6, bowl * 0.74, z - 0.04], [0.29, W * 0.84, bowl * 0.92, z - 0.02], [0.37, W * 0.96, bowl * 0.99, z], [0.395, W * 0.94, bowl * 0.98, z]]))
  kit.add('body', slab(egg(W * 0.98, bowl), 0.022, 0.01), { at: [0, 0.396, z] })
  kit.add('body', slab(egg(W * 0.99, bowl * 1.01), 0.024, 0.012), { at: [0, 0.42, z] })
  const tank = H - 0.4
  kit.add('body', board(W * 0.94, tank - 0.03, 0.17, 0.026), { at: [0, 0.4 + (tank - 0.03) / 2, -D / 2 + 0.09] })
  kit.add('body', board(W * 0.98, 0.03, 0.185, 0.012), { at: [0, H - 0.015, -D / 2 + 0.0925] })
  kit.add('handles', disc(0.022, 0.008, 0.003, 24), { at: [0, H, -D / 2 + 0.09] })
}

export const buildBasin = (kit, { width: W, depth: D, height: H, options: o }) => {
  // the bowl is turned on a lathe with its hollow inside, then made oval
  const r = 0.5
  const h = 0.16
  const profile = [[0, 0], [r * 0.5, 0], [r * 0.86, h * 0.45], [r, h * 0.94], [r * 0.985, h], [r * 0.93, h], [r * 0.9, h * 0.9], [r * 0.72, h * 0.42], [r * 0.3, h * 0.2], [0, h * 0.18]]
  kit.add('body', turned(softProfile(profile, 0.02), 56), { at: [0, H - h, 0.01], size: [W, 1, D - 0.02] })
  if (o.stand === 'cabinet') {
    kit.add('fronts', board(W * 0.96, H - h - 0.08, D * 0.84, 0.004), { at: [0, (H - h - 0.08) / 2 + 0.1, -D * 0.05] })
  } else {
    kit.add('body', turned(softProfile([[0, 0], [0.12, 0], [0.105, 0.05], [0.075, H * 0.4], [0.1, H - h + 0.02], [0, H - h + 0.02]], 0.03), 36), { at: [0, 0, -0.02], size: [1, 1, 0.9] })
  }
  kit.add('handles', disc(0.02, 0.005, 0.002, 20), { at: [0, H - h * 0.8, 0.01] })
  addTap(kit, 0, H - 0.005, -D / 2 + 0.055, 0.15, 0.12)
}

export const buildBathtub = (kit, { width: W, depth: D, height: H }) => {
  // a wall going around, thicker at the rim, with water inside
  const ring = (w, d) => Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2
    const soft = (v) => Math.sign(v) * Math.abs(v) ** 0.45
    return [(soft(Math.cos(a)) * w) / 2, (soft(Math.sin(a)) * d) / 2]
  })
  const levels = [[0.02, 0.82, 0.76], [0.1, 0.9, 0.86], [H - 0.05, 0.99, 0.98], [H - 0.012, 1, 1], [H, 0.985, 0.97], [H, 0.93, 0.86], [H - 0.03, 0.91, 0.82], [0.12, 0.76, 0.66], [0.09, 0.6, 0.5]]
  const shape = tubeFromRings(levels.map(([y, w, d]) => ring(W * w, D * d).map(([x, z]) => [x, y, z])))
  kit.add('body', shape)
  kit.add('body', slab(ring(W * 0.62, D * 0.52), 0.01, 0.004), { at: [0, 0.085, 0] })
  kit.add('water', slab(ring(W * 0.87, D * 0.77), 0.004, 0.001), { at: [0, H * 0.7, 0] })
  addTap(kit, 0, H - 0.004, -D / 2 + 0.045, 0.16, 0.13)
}

// Joins a pile of rings with the same number of points into one skin
const tubeFromRings = (rings) => {
  const n = rings[0].length
  const net = slab(rings[0].map(([x, , z]) => [x, z]), 0.01, 0.001)
  const index = []
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < n; i++) {
      const [a, b] = [r * n + i, r * n + ((i + 1) % n)]
      index.push(a, a + n, b, b, a + n, b + n)
    }
  }
  const { position } = net.attributes
  net.setAttribute('position', new position.constructor(new Float32Array(rings.flat(2)), 3))
  net.setIndex(index)
  return net
}

export const buildShower = (kit, { width: W, depth: D, height: H }) => {
  kit.add('body', board(W, 0.05, D, 0.014), { at: [0, 0.025, 0] })
  kit.add('handles', disc(0.045, 0.004, 0.002, 28), { at: [0, 0.05, 0] })
  // glass on the two open sides, held by thin steel posts
  kit.add('glass', board(W - 0.02, H - 0.08, 0.008, 0.002), { at: [0, H / 2 + 0.02, D / 2 - 0.016] })
  kit.add('glass', board(0.008, H - 0.08, D - 0.02, 0.002), { at: [W / 2 - 0.016, H / 2 + 0.02, 0] })
  for (const [x, z] of [[W / 2 - 0.016, D / 2 - 0.016], [-W / 2 + 0.016, D / 2 - 0.016], [W / 2 - 0.016, -D / 2 + 0.016]]) kit.add('handles', board(0.022, H - 0.05, 0.022, 0.003), { at: [x, H / 2 + 0.025, z] })
  kit.add('handles', bar([[W * 0.2, H * 0.44, D / 2 + 0.012], [W * 0.2, H * 0.6, D / 2 + 0.012]], 0.016, 0.014))
  for (const y of [H * 0.455, H * 0.585]) kit.add('handles', tube([[W * 0.2, y, D / 2 - 0.016], [W * 0.2, y, D / 2 + 0.012]], 0.01))
  // the pipe, the wide rain head and the mixer, all held by the wall behind
  const [x, wall] = [-W / 2 + 0.35, -D / 2]
  const z = wall + 0.04
  kit.add('handles', tube([[x, H * 0.5, z], [x, H * 0.9, z], [x, H * 0.955, z + 0.1], [x, H * 0.957, z + 0.27], [x, H * 0.945, z + 0.33], [x, H * 0.92, z + 0.34]], 0.02, { steps: 34 }))
  kit.add('handles', disc(0.12, 0.012, 0.004, 40), { at: [x, H * 0.92 - 0.01, z + 0.34] })
  kit.add('handles', board(0.26, 0.04, 0.045, 0.012), { at: [x, H * 0.5, z + 0.01] })
  for (const [side, y] of [[-0.09, H * 0.5], [0.09, H * 0.5], [0, H * 0.84]]) kit.add('handles', tube([[x + side, y, wall], [x + side, y, z]], 0.018))
}
