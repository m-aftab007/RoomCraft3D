// The things that turn a room into a home: rugs, mirrors, curtains, a TV,
// pictures, a clock.

import * as THREE from 'three'
import { random } from '../../paint/noise.jsx'
import { bar, board, disc, mould, outline, slab, softProfile, tube, turned } from '../shapes.jsx'

// A rug is a thin slab. Its pattern is painted from the recipe's colours
// (paint/paintings.jsx), so the shape only has to be laid out from edge to edge.
export const buildRug = (kit, { width: W, depth: D, options: o }) => {
  const thick = o.pattern === 'shaggy' ? 0.028 : 0.012
  const rug = slab(outline(o.shape, W, D, 0.02), thick, 0.006)
  const { position } = rug.attributes
  const uv = new Float32Array(position.count * 2)
  for (let i = 0; i < position.count; i++) {
    uv[i * 2] = position.getX(i) / W + 0.5
    uv[i * 2 + 1] = position.getZ(i) / D + 0.5
  }
  rug.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  kit.add('rug', rug, { flat: true })
  if (o.fringe) {
    const next = random(3)
    for (const s of [-1, 1]) {
      for (let z = -D / 2 + 0.01; z < D / 2; z += 0.017) {
        const thread = new THREE.BoxGeometry(0.055, 0.003, 0.007)
        kit.add('fringe', thread, { at: [s * (W / 2 + 0.024), 0.003, z], turn: [0, next() * 24 - 12, 0] })
      }
    }
  }
}

// The outline of a mirror around its middle, as a list of [x, y]
export const mirrorEdge = (shape, w, h) => {
  if (shape !== 'arch') return outline(shape, w, h, 0.012)
  const r = w / 2
  const edge = [[-r, -h / 2 + 0.01], [r, -h / 2 + 0.01]]
  for (let i = 0; i <= 20; i++) edge.push([Math.cos((i / 20) * Math.PI) * r, h / 2 - r + Math.sin((i / 20) * Math.PI) * r])
  return edge
}

// The frame follows the outline of the glass: round, arched or square
export const buildMirror = (kit, { width: W, height: H, depth: D, options: o }) => {
  const frame = 0.024
  const edge = mirrorEdge(o.shape, W - frame, H - frame)

  // a standing mirror leans against the wall behind it
  const lean = o.standing ? -Math.min(8, (Math.atan(D / H) * 180) / Math.PI) : 0
  const middle = [0, H / 2, o.standing ? 0 : -D / 2 + 0.014]
  // the outline lies flat, so it is turned upright; z goes down when it is
  const upright = edge.map(([x, z]) => [x, -z])
  kit.add('mirror', slab(upright, 0.006, 0.001), { at: middle, turn: [90 + lean, 0, 0] })
  const steps = edge.length
  const line = edge.map(([x, y]) => [x, y, 0])
  const leanBack = (lean * Math.PI) / 180
  const turned3 = line.map(([x, y]) => [x, middle[1] + y * Math.cos(leanBack), middle[2] + 0.003 + y * Math.sin(leanBack)])
  if (o.shape === 'round' || o.shape === 'arch') {
    // points close together keep the corners of the arch sharp
    const dense = o.shape === 'arch' ? turned3.flatMap((p, i) => {
      const q = turned3[(i + 1) % steps]
      const far = Math.hypot(q[0] - p[0], q[1] - p[1])
      const n = Math.max(1, Math.ceil(far / 0.08))
      return Array.from({ length: n }, (_, k) => p.map((v, a) => v + ((q[a] - v) * k) / n))
    }) : turned3
    kit.add('frame', bar(dense, 0.026, frame, { side: [0, 0, 1], closed: true, steps: dense.length * 2 }))
  } else {
    for (const s of [-1, 1]) {
      kit.add('frame', board(frame, H, 0.028, 0.003), { at: [s * (W / 2 - frame / 2), middle[1], middle[2]], turn: [lean, 0, 0] })
      kit.add('frame', board(W, frame, 0.028, 0.003), { at: [0, middle[1] + s * (H / 2 - frame / 2) * Math.cos(leanBack), middle[2] + s * (H / 2 - frame / 2) * Math.sin(leanBack)], turn: [lean, 0, 0] })
    }
  }
}

// Two curtains on a rod, gathered in soft folds. The rod is held away from
// the wall, so the cloth hangs in front of the window sill and not in it.
export const buildCurtain = (kit, { width: W, height: H, depth: D, options: o }) => {
  const swing = Math.min(D * 0.42, 0.045) // how far the folds go forwards and back
  const z = D / 2 - swing - 0.003
  kit.add('rod', tube([[-W / 2 + 0.03, H - 0.03, z], [W / 2 - 0.03, H - 0.03, z]], 0.024))
  for (const s of [-1, 1]) {
    kit.add('rod', turned([[0, 0], [0.018, 0.004], [0.026, 0.02], [0.018, 0.038], [0, 0.044]], 20), { at: [s * (W / 2 - 0.035), H - 0.03, z], turn: [0, 0, -s * 90] })
    // the arm that holds it, and its plate on the wall
    const x = s * (W / 2 - 0.04)
    kit.add('rod', tube([[x, H - 0.03, -D / 2 + 0.003], [x, H - 0.03, z]], 0.014))
    kit.add('rod', turned([[0, 0], [0.024, 0], [0.022, 0.006], [0, 0.007]], 20), { at: [x, H - 0.03, -D / 2], turn: [90, 0, 0] })
  }
  kit.letThrough('cloth', 0.3)
  const wide = o.open === false ? W / 2 - 0.05 : W * 0.26
  const folds = Math.max(3, Math.round(wide / 0.085))
  for (const s of [-1, 1]) {
    const cloth = board(wide, H - 0.06, 0.006, 0.002, [wide / folds / 9, 0.3, 0.1])
    kit.add('cloth', mould(cloth, [wide, H, 0.006], (p, a, b) => {
      const u = (a + 1) / 2
      const low = 0.5 - b / 2
      const wave = Math.sin(u * folds * Math.PI * 2 + Math.sin(low * 3 + u * 5) * 0.5)
      p.z += wave * swing * (0.72 + low * 0.28)
      return 0.74 + 0.26 * (wave / 2 + 0.5)
    }), { at: [s * (W / 2 - 0.045 - wide / 2), (H - 0.05) / 2, z] })
  }
}

export const buildTv = (kit, { width: W, height: H, depth: D, options: o }) => {
  const foot = o.standing ? 0.06 : 0
  const h = H - foot
  kit.add('case', board(W, h, 0.028, 0.004), { at: [0, foot + h / 2, -0.004] })
  kit.add('screen', board(W - 0.014, h - 0.018, 0.004, 0.001), { at: [0, foot + h / 2 + 0.003, 0.0115] })
  kit.add('case', board(W * 0.6, h * 0.42, 0.03, 0.008), { at: [0, foot + h * 0.36, -0.028] })
  if (foot) for (const s of [-1, 1]) kit.add('case', bar([[s * W * 0.36, foot + 0.02, 0], [s * W * 0.37, 0.006, 0], [s * W * 0.37, 0.004, D / 2 - 0.02]], 0.022, 0.008))
  if (foot) for (const s of [-1, 1]) kit.add('case', bar([[s * W * 0.37, 0.004, 0], [s * W * 0.37, 0.004, -D / 2 + 0.02]], 0.022, 0.008))
}

// A framed picture. The painting itself comes from paint/paintings.jsx.
export const buildPicture = (kit, { width: W, height: H, depth: D }) => {
  const frame = Math.min(0.03, W * 0.06)
  const z = -D / 2 + 0.014
  for (const s of [-1, 1]) {
    kit.add('frame', board(frame, H, 0.026, 0.003), { at: [s * (W / 2 - frame / 2), H / 2, z] })
    kit.add('frame', board(W - frame * 2, frame, 0.026, 0.003), { at: [0, H / 2 + s * (H / 2 - frame / 2), z] })
  }
  const [w, h] = [W - frame * 2 + 0.002, H - frame * 2 + 0.002]
  kit.add('mount', board(w, h, 0.006, 0.001), { at: [0, H / 2, z - 0.004] })
  const art = new THREE.PlaneGeometry(w * 0.74, h * 0.74)
  kit.add('art', art, { at: [0, H / 2, z + 0.0005], flat: true })
}

export const buildClock = (kit, { width: W, depth: D }) => {
  const r = W / 2
  kit.add('case', turned(softProfile([[0, 0], [r, 0], [r, D * 0.8], [r * 0.93, D], [r * 0.9, D * 0.7], [0, D * 0.68]], 0.004), 56), { at: [0, r, -D / 2], turn: [90, 0, 0] })
  kit.add('face', disc(r * 0.91, D * 0.71, 0.001, 56), { at: [0, r, -D / 2], turn: [90, 0, 0] })
  const front = -D / 2 + D * 0.73
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const long = i % 3 ? r * 0.08 : r * 0.15
    kit.add('hands', board(i % 3 ? 0.004 : 0.007, long, 0.002, 0.0005), { at: [Math.sin(a) * (r * 0.84 - long / 2), r + Math.cos(a) * (r * 0.84 - long / 2), front], turn: [0, 0, (-a * 180) / Math.PI] })
  }
  // ten past ten, as in every clock shop
  for (const [deg, long, wide] of [[-55, 0.46, 0.012], [60, 0.68, 0.008]]) {
    const a = (deg * Math.PI) / 180
    kit.add('hands', board(wide, r * long, 0.003, 0.001), { at: [Math.sin(a) * r * long * 0.42, r + Math.cos(a) * r * long * 0.42, front + 0.003], turn: [0, 0, -deg] })
  }
  kit.add('hands', disc(0.008, 0.008, 0.002, 18), { at: [0, r, front], turn: [90, 0, 0] })
}

// An air conditioner's indoor unit
export const buildAc = (kit, { width: W, height: H, depth: D }) => {
  const body = board(W, H, D, 0.03, 0.06)
  kit.add('case', mould(body, [W, H, D], (p, a, b, c) => {
    // the front bows out and curls under
    if (c > 0) p.z -= Math.max(0, -b) ** 2 * D * 0.42 + Math.max(0, b) ** 6 * D * 0.12
  }), { at: [0, H / 2, 0] })
  kit.add('vent', board(W * 0.86, 0.006, D * 0.34, 0.002), { at: [0, H * 0.1, D * 0.2], turn: [34, 0, 0] })
  kit.add('vent', board(W * 0.84, 0.003, 0.004, 0.001), { at: [0, H * 0.3, D * 0.5 - D * 0.07] })
}

// A woven basket for blankets or toys
export const buildBasket = (kit, { width: W, height: H }) => {
  const r = W / 2
  kit.add('body', turned(softProfile([[0, 0], [r * 0.82, 0], [r, H * 0.45], [r * 0.94, H], [r * 0.88, H], [r * 0.93, H * 0.45], [r * 0.76, 0.02], [0, 0.02]], 0.02), 44))
  for (const s of [-1, 1]) kit.add('body', tube([[s * r * 0.92, H * 0.86, -0.07], [s * r * 1.02, H + 0.05, 0], [s * r * 0.92, H * 0.86, 0.07]], 0.016, { side: [0, 1, 0] }))
}
