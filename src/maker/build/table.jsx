// Tables of every kind: dining, coffee, side and console tables, and desks.
// A table is a top and a base, and any top goes with any base.

import addLegs from './legs.jsx'
import { bar, board, disc, outline, slab, softProfile, tube, turned } from '../shapes.jsx'
import { addFront } from './storage.jsx'

const addBase = (kit, style, legs, W, D, H, shape) => {
  const round = shape === 'round' || shape === 'oval'
  // legs of a round table stand further inside
  const [x, z] = round ? [W * 0.33, D * 0.33] : [W / 2 - 0.05, D / 2 - 0.05]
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
    for (const s of [-1, 1]) {
      const at = s * W * 0.33
      for (const t of [-1, 1]) kit.add('base', bar([[at, 0, t * (D / 2 - 0.08)], [at, H, t * D * 0.12]], 0.07, 0.045))
      kit.add('base', board(0.06, 0.055, D * 0.72, 0.006), { at: [at, H - 0.028, 0] })
      kit.add('base', board(0.045, 0.05, D * 0.5, 0.006), { at: [at, H * 0.36, 0] })
    }
    kit.add('base', board(W * 0.68, 0.07, 0.035, 0.006), { at: [0, H * 0.36, 0] })
  } else if (style === 'cross') {
    for (const s of [-1, 1]) {
      const at = s * (W / 2 - 0.16)
      for (const t of [-1, 1]) kit.add('base', bar([[at, 0.004, t * (D / 2 - 0.05)], [at, H, -t * (D / 2 - 0.05)]], 0.07, 0.03, { soft: 0.12 }))
    }
  } else if (style === 'frame') {
    // a closed steel loop at both ends
    for (const s of [-1, 1]) {
      const at = s * (W / 2 - Math.min(0.12, W * 0.12))
      const half = D / 2 - 0.04
      for (const t of [-1, 1]) kit.add('base', board(0.045, H, 0.02, 0.002), { at: [at, H / 2, t * half] })
      for (const y of [0.01, H - 0.01]) kit.add('base', board(0.045, 0.02, half * 2, 0.002), { at: [at, y, 0] })
    }
  } else if (style === 'panel') {
    for (const s of [-1, 1]) kit.add('base', board(0.036, H, D - 0.03, 0.005), { at: [s * (W / 2 - 0.03), H / 2, 0] })
    kit.add('base', board(W - 0.1, H * 0.36, 0.02, 0.004), { at: [0, H - H * 0.18, -D / 2 + 0.06] })
  } else {
    addLegs(kit, 'base', legs, H, [[-x, -z], [x, -z], [-x, z], [x, z]], Math.max(0.034, small * (H > 0.6 ? 0.075 : 0.07)))
    // boards under the top that keep the legs together
    if (legs !== 'hairpin' && legs !== 'metal' && !round) {
      const drop = Math.min(0.09, H * 0.16)
      for (const s of [-1, 1]) {
        kit.add('base', board(W - 0.13, drop, 0.02, 0.003), { at: [0, H - drop / 2, s * (z + 0.002)] })
        kit.add('base', board(0.02, drop, D - 0.13, 0.003), { at: [s * (x + 0.002), H - drop / 2, 0] })
      }
    }
  }
}

const buildTable = (kit, { width: W, depth: D, height: H, options: o, parts }) => {
  const heavy = ['marble', 'stone'].includes(parts.top.material)
  const thick = parts.top.material === 'glass' ? 0.012 : heavy ? 0.026 : Math.min(0.036, 0.018 + W * 0.01)
  kit.add('top', slab(outline(o.shape, W, D, o.shape === 'soft' ? Math.min(W, D) * 0.18 : 0.014), thick, heavy ? 0.004 : 0.007), { at: [0, H - thick, 0] })
  addBase(kit, o.base, o.legs, W, D, H - thick, o.shape)
  if (o.shelf) {
    const [w, d] = o.shape === 'round' || o.shape === 'oval' ? [W * 0.6, D * 0.6] : [W - 0.12, D - 0.12]
    kit.add('top', slab(outline(o.shape, w, d, 0.03), 0.016), { at: [0, H * 0.28, 0] })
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
  if (o.monitor) buildMonitor(kit, H, -D * 0.18)
}

// A screen, a keyboard and a mouse on the desk
const buildMonitor = (kit, y, z) => {
  kit.add('screen', board(0.61, 0.36, 0.018, 0.005), { at: [0, y + 0.31, z] })
  kit.add('case', board(0.62, 0.37, 0.016, 0.006), { at: [0, y + 0.31, z - 0.006] })
  kit.add('case', bar([[0, y + 0.3, z - 0.02], [0, y + 0.12, z - 0.045], [0, y + 0.01, z - 0.03]], 0.05, 0.012))
  kit.add('case', disc(0.11, 0.008, 0.003), { at: [0, y, z - 0.02] })
  kit.add('case', board(0.43, 0.014, 0.13, 0.005), { at: [0, y + 0.008, z + 0.27] })
  kit.add('case', board(0.06, 0.026, 0.1, 0.012), { at: [0.3, y + 0.013, z + 0.28] })
  kit.add('case', tube([[0, y + 0.02, z - 0.06], [0, y + 0.004, z - 0.12]], 0.006))
}

export default buildTable
