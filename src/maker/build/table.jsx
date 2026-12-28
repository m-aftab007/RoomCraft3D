// Tables of every kind: dining, coffee, side and console tables, and desks.
// A table is a top and a base, and any top goes with any base.

import addLegs from './legs.jsx'
import { bar, board, disc, outline, slab, softProfile, tube, turned } from '../shapes.jsx'
import { addFront } from './storage.jsx'

const SHELF = 0.28 // how high the shelf of a table hangs, as a share of its height

const isRound = (shape) => shape === 'round' || shape === 'oval'
// the radius of the corners of the top
const cornerOf = (shape, W, D) => (shape === 'soft' ? Math.min(W, D) * 0.18 : 0.014)

// How far the top reaches to the front, `x` metres beside its middle. The
// base has to end before that: under a round top there is less room at the
// sides, and its corners would look out.
const reach = (shape, W, D, x) => {
  if (isRound(shape)) return (D / 2) * Math.sqrt(Math.max(0, 1 - (x / (W / 2)) ** 2))
  const r = cornerOf(shape, W, D)
  const into = Math.max(0, x - W / 2 + r)
  return D / 2 - r + Math.sqrt(Math.max(0, r * r - into * into))
}

// Returns [x, z], where the base can carry a shelf low above the floor: at
// one of its legs. Bases with a column in the middle return nothing.
const addBase = (kit, style, legs, W, D, H, shape) => {
  const round = isRound(shape)
  const small = Math.min(W, D)

  if (style === 'pedestal') {
    const r = small * 0.3
    const profile = [[0, 0], [r, 0], [r, 0.014], [r * 0.72, 0.03], [r * 0.3, 0.075], [0.036, H * 0.3], [0.032, H * 0.55], [0.045, H * 0.8], [r * 0.42, H - 0.012], [r * 0.42, H], [0, H]]
    kit.add('base', turned(softProfile(profile, 0.02), 44), { size: [W > D ? W / D : 1, 1, D > W ? D / W : 1] })
  } else if (style === 'drum') {
    // a fluted column under the whole top
    const count = round ? 40 : 0
    kit.add('base', slab(outline(shape, W * 0.58, D * 0.58, 0.05), H, 0.008))
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2
      kit.add('base', bar([[Math.cos(angle) * W * 0.29, 0.004, Math.sin(angle) * D * 0.29], [Math.cos(angle) * W * 0.29, H, Math.sin(angle) * D * 0.29]], W * 0.045, W * 0.045, { round: true }))
    }
  } else if (style === 'trestle') {
    const x = W * (round ? 0.3 : 0.33)
    const foot = Math.min(D / 2 - 0.08, reach(shape, W, D, x + 0.035) - 0.045)
    const beam = Math.min(D * 0.36, reach(shape, W, D, x + 0.03) - 0.05)
    const head = Math.min(D * 0.12, foot * 0.6)
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) kit.add('base', bar([[s * x, 0, t * foot], [s * x, H, t * head]], 0.07, 0.045))
      kit.add('base', board(0.06, 0.055, beam * 2, 0.006), { at: [s * x, H - 0.028, 0] })
      kit.add('base', board(0.045, 0.05, Math.min(D * 0.5, foot * 1.5), 0.006), { at: [s * x, H * 0.36, 0] })
    }
    kit.add('base', board(x * 2 + 0.03, 0.07, 0.035, 0.006), { at: [0, H * 0.36, 0] })
    return [x, foot + (head - foot) * SHELF]
  } else if (style === 'cross') {
    const x = round ? W * 0.3 : W / 2 - Math.min(0.16, W * 0.2)
    const z = reach(shape, W, D, x + 0.035) - 0.05
    for (const s of [-1, 1]) for (const t of [-1, 1]) kit.add('base', bar([[s * x, 0.004, t * z], [s * x, H, -t * z]], 0.07, 0.03, { soft: 0.12 }))
    return [x, z * (1 - 2 * SHELF)]
  } else if (style === 'frame') {
    // a closed steel loop at both ends
    const x = round ? W * 0.3 : W / 2 - Math.min(0.12, W * 0.12)
    const z = reach(shape, W, D, x + 0.0225) - 0.04
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) kit.add('base', board(0.045, H, 0.02, 0.002), { at: [s * x, H / 2, t * z] })
      for (const y of [0.01, H - 0.01]) kit.add('base', board(0.045, 0.02, z * 2, 0.002), { at: [s * x, y, 0] })
    }
    return [x, z]
  } else if (style === 'panel') {
    for (const s of [-1, 1]) kit.add('base', board(0.036, H, D - 0.03, 0.005), { at: [s * (W / 2 - 0.03), H / 2, 0] })
    kit.add('base', board(W - 0.1, H * 0.36, 0.02, 0.004), { at: [0, H - H * 0.18, -D / 2 + 0.06] })
  } else {
    const thick = Math.min(0.1, Math.max(0.034, small * (H > 0.6 ? 0.075 : 0.07)))
    // from the middle of a leg to its outside, straight and across its corner
    const half = { fancy: thick * 0.62, hairpin: 0.026, metal: 0.024 }[legs] ?? thick / 2
    const across = legs === 'block' || legs === 'hairpin' ? half * Math.SQRT2 : half
    const r = cornerOf(shape, W, D)
    const inset = Math.max(0.05, half + 0.01, r - (r - 0.006 - across) / Math.SQRT2)
    const [x, z] = [W, D].map((side) => (round ? (side / 2 - across) * 0.65 : side / 2 - inset))
    addLegs(kit, 'base', legs, H, [[-x, -z], [x, -z], [-x, z], [x, z]], thick)
    // boards under the top that keep the legs together
    if (legs !== 'hairpin' && legs !== 'metal' && !round) {
      const drop = Math.min(0.09, H * 0.16)
      for (const s of [-1, 1]) {
        kit.add('base', board(x * 2 - 0.03, drop, 0.02, 0.003), { at: [0, H - drop / 2, s * (z + 0.002)] })
        kit.add('base', board(0.02, drop, z * 2 - 0.03, 0.003), { at: [s * (x + 0.002), H - drop / 2, 0] })
      }
    }
    return legs === 'hairpin' ? [x + 0.014, z + 0.014] : [x, z]
  }
}

const buildTable = (kit, { width: W, depth: D, height: H, options: o, parts }) => {
  const heavy = ['marble', 'stone'].includes(parts.top.material)
  const thick = parts.top.material === 'glass' ? 0.012 : heavy ? 0.026 : Math.min(0.036, 0.018 + W * 0.01)
  kit.add('top', slab(outline(o.shape, W, D, cornerOf(o.shape, W, D)), thick, heavy ? 0.004 : 0.007), { at: [0, H - thick, 0] })
  const held = addBase(kit, o.base, o.legs, W, D, H - thick, o.shape)
  if (o.shelf) {
    // it is as large as the legs stand apart, so that they carry it
    let [w, d] = held ? held.map((side) => side * 2) : [W * 0.6, D * 0.6]
    if (held && isRound(o.shape)) {
      const far = Math.hypot(w / W, d / D)
      ;[w, d] = [W * far, D * far]
    }
    kit.add('top', slab(outline(o.shape, w, d, 0.012), 0.016), { at: [0, H * SHELF, 0] })
  }
}

// A desk: a table with drawers hanging under one or both ends
export const buildDesk = (kit, recipe) => {
  const { width: W, depth: D, height: H, options: o } = recipe
  const thick = 0.028
  if (o.corner) {
    // an L of two tops, the short one along the left wall
    const deep = Math.min(0.62, D * 0.45)
    kit.add('top', slab(outline('soft', W, deep, 0.012), thick), { at: [0, H - thick, -D / 2 + deep / 2] })
    kit.add('top', slab(outline('soft', deep, D - deep, 0.012), thick), { at: [-W / 2 + deep / 2, H - thick, deep / 2] })
    for (const [x, z] of [[-W / 2 + 0.05, -D / 2 + 0.05], [W / 2 - 0.05, -D / 2 + 0.05], [W / 2 - 0.05, -D / 2 + deep - 0.05], [-W / 2 + 0.05, D / 2 - 0.05], [-W / 2 + deep - 0.05, D / 2 - 0.05]]) kit.add('base', board(0.04, H - thick, 0.04, 0.003), { at: [x, (H - thick) / 2, z] })
  } else {
    kit.add('top', slab(outline('soft', W, D, 0.012), thick), { at: [0, H - thick, 0] })
    addBase(kit, o.base, o.legs, W, D, H - thick, 'rect')
  }

  const sides = { left: [-1], right: [1], both: [-1, 1], none: [] }[o.drawers || 'none']
  const boxW = Math.min(0.4, W * 0.3)
  const boxH = o.base === 'panel' ? H - thick - 0.06 : 0.26
  const boxD = (o.corner ? Math.min(0.62, D * 0.45) : D) - 0.1
  for (const s of sides) {
    const x = s * (W / 2 - boxW / 2 - 0.075)
    const y = H - thick - boxH / 2
    kit.add('body', board(boxW, boxH, boxD, 0.003), { at: [x, y, o.corner ? -D / 2 + boxD / 2 + 0.03 : -0.01] })
    const count = Math.max(1, Math.round(boxH / 0.14))
    const front = (o.corner ? -D / 2 + boxD + 0.03 : boxD / 2 - 0.01) + 0.009
    for (let i = 0; i < count; i++) addFront(kit, { x, y: y - boxH / 2 + (boxH * (i + 0.5)) / count, z: front, w: boxW - 0.006, h: boxH / count - 0.006, style: 'flat', handle: o.handles || 'bar', drawer: true })
  }
  if (o.monitor) buildMonitor(kit, H, -D / 2, o.corner ? -D / 2 + Math.min(0.62, D * 0.45) : D / 2)
}

// A screen, a keyboard and a mouse, between the back and the front of the top
const buildMonitor = (kit, y, back, front) => {
  const z = back + (front - back) * 0.32
  const keys = Math.min(z + 0.27, front - 0.085)
  kit.add('screen', board(0.61, 0.36, 0.018, 0.005), { at: [0, y + 0.31, z] })
  kit.add('case', board(0.62, 0.37, 0.016, 0.006), { at: [0, y + 0.31, z - 0.006] })
  kit.add('case', bar([[0, y + 0.3, z - 0.02], [0, y + 0.12, z - 0.045], [0, y + 0.01, z - 0.03]], 0.05, 0.012))
  kit.add('case', disc(0.11, 0.008, 0.003), { at: [0, y, z - 0.02] })
  kit.add('case', board(0.43, 0.014, 0.13, 0.005), { at: [0, y + 0.008, keys] })
  kit.add('case', board(0.06, 0.026, 0.1, 0.012), { at: [0.3, y + 0.013, keys + 0.01] })
  kit.add('case', tube([[0, y + 0.02, z - 0.06], [0, y + 0.004, z - 0.12]], 0.006))
}

export default buildTable
