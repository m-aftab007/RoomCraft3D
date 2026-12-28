// Kitchen and laundry machines and units

import { bar, board, cushion, disc, softProfile, tube, turned } from '../shapes.jsx'
import { addFront } from './storage.jsx'

export const buildFridge = (kit, { width: W, depth: D, height: H, options: o }) => {
  const door = 0.055
  const deep = D - door - 0.03
  kit.add('case', board(W, H - 0.03, deep, 0.006), { at: [0, H / 2 + 0.015, -D / 2 + deep / 2] })
  const z = D / 2 - 0.03 - door / 2
  const add = (x, y, w, h, side) => {
    kit.add('body', board(w - 0.005, h - 0.005, door, 0.012), { at: [x, y, z] })
    const hx = x + side * (w / 2 - 0.045)
    kit.add('handles', board(0.018, Math.min(0.5, h * 0.62), 0.014, 0.005), { at: [hx, y, D / 2 - 0.007] })
    for (const s of [-1, 1]) kit.add('handles', board(0.012, 0.018, 0.028, 0.003), { at: [hx, y + s * Math.min(0.2, h * 0.24), D / 2 - 0.02] })
  }
  const [low, high] = [0.035, H]
  if (o.style === 'double') {
    // two tall doors next to each other
    for (const s of [-1, 1]) add((s * W) / 4, (low + high) / 2, W / 2, high - low, -s)
    kit.add('vent', board(W * 0.16, 0.3, 0.004, 0.002), { at: [-W * 0.27, H * 0.6, D / 2 - 0.029] })
  } else {
    const split = low + (high - low) * 0.7
    add(0, (low + split) / 2, W, split - low, 1)
    add(0, (split + high) / 2, W, high - split, 1)
  }
  for (const s of [-1, 1]) kit.add('vent', disc(0.02, 0.03, 0.003, 16), { at: [s * (W / 2 - 0.06), 0, D * 0.3] })
}

// The worktop unit everything in a kitchen row is based on
const addUnit = (kit, { width: W, depth: D, height: H, options: o }, count, drawers = 0) => {
  const [plinth, top] = [0.09, 0.03]
  const deep = D - 0.045
  const h = H - plinth - top
  kit.add('body', board(W, h, deep, 0.002), { at: [0, plinth + h / 2, -D / 2 + deep / 2] })
  kit.add('body', board(W - 0.01, plinth, deep - 0.05, 0.002), { at: [0, plinth / 2, -D / 2 + (deep - 0.05) / 2] })
  const w = W / count
  for (let i = 0; i < count; i++) {
    const x = -W / 2 + w * (i + 0.5)
    const front = { x, z: -D / 2 + deep, w: w - 0.004, handle: o.handles, style: o.front }
    const drawer = i < drawers ? h * 0.26 : 0
    if (drawer) addFront(kit, { ...front, y: H - top - drawer / 2, h: drawer - 0.004, drawer: true })
    addFront(kit, { ...front, y: plinth + (h - drawer) / 2, h: h - drawer - 0.004, hinge: i % 2 ? 'right' : 'left' })
  }
}

export const buildCounter = (kit, recipe) => {
  const { width: W, depth: D, height: H, options: o } = recipe
  const count = Math.max(1, Math.round(W / 0.5))
  addUnit(kit, recipe, count, o.drawers ?? 1)
  const top = H - 0.03
  if (!o.sink) {
    kit.add('top', board(W, 0.03, D, 0.004), { at: [0, top + 0.015, 0] })
    return
  }
  // the worktop is laid around the bowl, so the bowl is really hollow
  const [bw, bd] = [Math.min(0.5, W * 0.55), 0.38]
  const z = 0.03
  const side = (W - bw) / 2
  for (const s of [-1, 1]) {
    kit.add('top', board(side, 0.03, D, 0.004), { at: [s * (W / 2 - side / 2), top + 0.015, 0] })
    const strip = s < 0 ? D / 2 + z - bd / 2 : D / 2 - z - bd / 2
    kit.add('top', board(bw, 0.03, strip, 0.004), { at: [0, top + 0.015, s < 0 ? -D / 2 + strip / 2 : D / 2 - strip / 2] })
    kit.add('steel', board(0.012, 0.17, bd, 0.004), { at: [s * (bw / 2 - 0.004), top - 0.055, z] })
    kit.add('steel', board(bw, 0.17, 0.012, 0.004), { at: [0, top - 0.055, z + s * (bd / 2 - 0.004)] })
  }
  kit.add('steel', board(bw, 0.01, bd, 0.004), { at: [0, top - 0.14, z] })
  kit.add('handles', disc(0.024, 0.006, 0.002, 24), { at: [0, top - 0.137, z] })
  addTap(kit, 0, H, z - bd / 2 - 0.035, 0.28, 0.17)
}

// A curved mixer tap. reach is how far it comes forward.
export const addTap = (kit, x, y, z, tall, reach) => {
  kit.add('handles', disc(0.024, 0.02, 0.004, 24), { at: [x, y, z] })
  kit.add('handles', tube([[x, y + 0.01, z], [x, y + tall * 0.7, z], [x, y + tall, z + reach * 0.4], [x, y + tall * 0.86, z + reach * 0.9], [x, y + tall * 0.68, z + reach]], 0.02, { steps: 28 }))
  kit.add('handles', bar([[x + 0.02, y + 0.05, z], [x + 0.07, y + 0.075, z + 0.01]], 0.013, 0.009))
}

export const buildStove = (kit, { width: W, depth: D, height: H }) => {
  const front = D / 2 - 0.045
  kit.add('body', board(W, H - 0.045, D - 0.045, 0.006), { at: [0, (H - 0.045) / 2 + 0.01, -0.0225] })
  kit.add('steel', board(W, 0.028, D, 0.005), { at: [0, H - 0.022, 0] })
  // the oven: a dark window in a steel door with a long handle
  kit.add('steel', board(W - 0.02, H * 0.52, 0.03, 0.006), { at: [0, H * 0.42, front + 0.012] })
  kit.add('screen', board(W * 0.7, H * 0.3, 0.006, 0.003), { at: [0, H * 0.4, front + 0.028] })
  kit.add('steel', tube([[-W * 0.36, H * 0.63, front + 0.046], [W * 0.36, H * 0.63, front + 0.046]], 0.016))
  for (const s of [-1, 1]) kit.add('steel', tube([[s * W * 0.33, H * 0.63, front + 0.02], [s * W * 0.33, H * 0.63, front + 0.046]], 0.012))
  kit.add('steel', board(W - 0.02, H * 0.11, 0.024, 0.005), { at: [0, H * 0.09, front + 0.01] })
  kit.add('steel', board(W, H * 0.12, 0.03, 0.005), { at: [0, H * 0.78, front + 0.01] })
  for (let i = 0; i < 5; i++) kit.add('iron', turned(softProfile([[0, 0], [0.02, 0], [0.017, 0.026], [0, 0.028]], 0.004), 20), { at: [(i - 2) * W * 0.17, H * 0.78, front + 0.024], turn: [90, 0, 0] })
  // four burners under two cast iron grates
  for (const [x, z, r] of [[-1, -1, 0.04], [1, -1, 0.05], [-1, 1, 0.05], [1, 1, 0.036]]) {
    const [bx, bz] = [x * W * 0.24, z * D * 0.22]
    kit.add('iron', disc(r, 0.014, 0.004, 28), { at: [bx, H - 0.01, bz] })
    kit.add('steel', disc(r * 0.62, 0.01, 0.003, 24), { at: [bx, H + 0.002, bz] })
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2
      kit.add('iron', bar([[bx + Math.cos(a) * W * 0.2, H + 0.02, bz + Math.sin(a) * D * 0.18], [bx + Math.cos(a) * 0.03, H + 0.024, bz + Math.sin(a) * 0.03]], 0.01, 0.01))
    }
  }
  for (const s of [-1, 1]) {
    for (const t of [-1, 0.001, 1]) kit.add('iron', bar([[s * W * 0.24 - W * 0.21, H + 0.016, t * D * 0.42], [s * W * 0.24 + W * 0.21, H + 0.016, t * D * 0.42]], 0.011, 0.011))
    for (const t of [-1, 1]) kit.add('iron', bar([[s * W * 0.24 + t * W * 0.21, H + 0.016, -D * 0.42], [s * W * 0.24 + t * W * 0.21, H + 0.016, D * 0.42]], 0.011, 0.011))
  }
}

export const buildWasher = (kit, { width: W, depth: D, height: H }) => {
  kit.add('body', board(W, H - 0.02, D - 0.03, 0.014), { at: [0, H / 2 + 0.01, -0.015] })
  const front = D / 2 - 0.03
  kit.add('steel', turned(softProfile([[0.13, 0], [0.19, 0], [0.19, 0.022], [0.15, 0.034], [0.13, 0.02], [0.13, 0]], 0.006), 52), { at: [0, H * 0.47, front], turn: [90, 0, 0] })
  kit.add('screen', turned([[0, 0.012], [0.09, 0.008], [0.14, -0.004]].toReversed().map(([r, y]) => [r, y]), 44), { at: [0, H * 0.47, front + 0.012], turn: [90, 0, 0] })
  kit.add('screen', board(W * 0.26, 0.06, 0.004, 0.002), { at: [W * 0.12, H * 0.88, front] })
  kit.add('steel', disc(0.032, 0.024, 0.005, 28), { at: [W * 0.36, H * 0.88, front - 0.002], turn: [90, 0, 0] })
  kit.add('body', cushion(W * 0.28, 0.075, 0.01, { round: 0.004, top: 0, front: 0, uneven: 0 }), { at: [-W * 0.32, H * 0.88, front] })
}
