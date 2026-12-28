// A dressing table: drawers, a mirror standing on them and a stool that is
// pushed in. The table part is as high as a desk, the mirror takes the rest
// of the height.

import addLegs, { corners } from './legs.jsx'
import { buildMirror, mirrorEdge } from './decor.jsx'
import { addFront } from './storage.jsx'
import { ball, board, cushion, disc } from '../shapes.jsx'

const TOP = 0.024 // thickness of the table top
const GAP = 0.004 // the line between two drawers

// a closed box with drawers in front: `across` columns of `down` drawers
const addDrawers = (kit, { x, w, bottom, top, D, across = 1, down = 1, o }) => {
  const deep = D - 0.03
  const h = top - bottom
  kit.add('body', board(w, h, deep, 0.003), { at: [x, bottom + h / 2, -0.012] })
  for (let i = 0; i < across; i++) {
    for (let k = 0; k < down; k++) {
      const place = { x: x - w / 2 + (w * (i + 0.5)) / across, y: bottom + (h * (k + 0.5)) / down, z: deep / 2 - 0.012 }
      addFront(kit, { ...place, w: w / across - GAP, h: h / down - GAP, style: o.front, handle: o.handles, drawer: true })
    }
  }
}

// Three mirrors, the outer two turned inwards so you see yourself from the side
const addTriple = (kit, W, h, y, z) => {
  const [middle, wing, frame] = [W * 0.46, W * 0.24, 0.02]
  const angle = (24 * Math.PI) / 180
  const panel = (x, depth, w, high, turn) => {
    const [along, back] = [Math.cos(turn), -Math.sin(turn)]
    const at = (across, up) => [x + along * across, y + high / 2 + up, depth + back * across]
    const turned = [0, (turn * 180) / Math.PI, 0]
    kit.add('mirror', board(w - frame, high - frame, 0.006, 0.001), { at: at(0, 0), turn: turned })
    for (const s of [-1, 1]) {
      kit.add('frame', board(frame, high, 0.024, 0.003), { at: at((s * (w - frame)) / 2, 0), turn: turned })
      kit.add('frame', board(w - frame, frame, 0.024, 0.003), { at: at(0, (s * (high - frame)) / 2), turn: turned })
    }
  }
  panel(0, z, middle, h, 0)
  for (const s of [-1, 1]) panel(s * (middle / 2 + (wing / 2) * Math.cos(angle)), z + (wing / 2) * Math.sin(angle), wing, h * 0.86, -s * angle)
}

// Points on the edge of the mirror at even distances, without its foot
const around = (edge, step) => {
  const points = []
  let rest = step / 2
  edge.forEach((from, i) => {
    const to = edge[(i + 1) % edge.length]
    const far = Math.hypot(to[0] - from[0], to[1] - from[1])
    for (; rest < far; rest += step) points.push([0, 1].map((k) => from[k] + ((to[k] - from[k]) * rest) / far))
    rest -= far
  })
  const foot = Math.min(...edge.map(([, y]) => y))
  return points.filter(([, y]) => y > foot + 0.05)
}

const buildDressing = (kit, { width: W, depth: D, height: H, options: o }) => {
  const high = Math.min(0.77, H * 0.56)
  const under = high - TOP
  const onLegs = o.legs !== 'plinth'
  const bottom = onLegs ? 0.15 : 0.06
  kit.add('body', board(W, TOP, D, 0.005), { at: [0, high - TOP / 2, 0] })

  let free = 0 // the width of the space for the knees
  if (o.style === 'chest') {
    addDrawers(kit, { x: 0, w: W - 0.02, bottom, top: under, D, across: W > 1.05 ? 2 : 1, down: 3, o })
  } else if (o.style === 'slim') {
    addDrawers(kit, { x: 0, w: W - 0.02, bottom: under - 0.13, top: under, D, across: W > 1.2 ? 3 : 2, o })
    free = W - 0.16
  } else {
    const side = Math.min(0.36, W * 0.29)
    for (const s of [-1, 1]) addDrawers(kit, { x: s * (W / 2 - 0.01 - side / 2), w: side, bottom, top: under, D, down: 3, o })
    addDrawers(kit, { x: 0, w: W - 0.02 - side * 2, bottom: under - 0.1, top: under, D, o })
    free = W - 0.02 - side * 2
  }

  if (o.style === 'slim') addLegs(kit, 'legs', onLegs ? o.legs : 'block', under - 0.126, corners(W, D, 0.045), 0.04)
  else if (onLegs) {
    const places = corners(W, D, 0.05)
    if (free) for (const s of [-1, 1]) places.push([s * (free / 2 + 0.05), D / 2 - 0.05], [s * (free / 2 + 0.05), -D / 2 + 0.05])
    addLegs(kit, 'legs', o.legs, bottom + 0.004, places, 0.036)
  } else if (free) {
    for (const s of [-1, 1]) kit.add('body', board((W - free) / 2 - 0.05, bottom + 0.004, D - 0.08, 0.002), { at: [s * ((W + free) / 4), bottom / 2, -0.02] })
  } else kit.add('body', board(W - 0.05, bottom + 0.004, D - 0.08, 0.002), { at: [0, bottom / 2, -0.02] })

  // the mirror stands at the back
  const [h, z] = [H - high, -D / 2 + 0.018]
  if (o.shape === 'triple') addTriple(kit, W, h, high, z)
  else {
    const w = o.shape === 'round' ? Math.min(h - 0.02, W * 0.86) : W * (o.shape === 'rect' ? 0.74 : 0.56)
    const tall = o.shape === 'round' ? w : h
    // built by the same code as a mirror on the wall, only moved up here
    const raised = { add: (part, shape, place = {}) => kit.add(part, shape, { ...place, at: (place.at || [0, 0, 0]).map((v, i) => v + [0, H - tall, z][i]) }) }
    buildMirror(raised, { width: w, height: tall, depth: 0, options: { shape: o.shape, standing: false } })
    if (o.shape === 'round') kit.add('frame', board(0.12, H - tall - high + 0.05, 0.02, 0.003), { at: [0, high + (H - tall - high + 0.05) / 2, z] })
    if (o.lights) for (const [x, y] of around(mirrorEdge(o.shape, w - 0.024, tall - 0.024), 0.135)) kit.add('bulbs', ball(0.017), { at: [x, H - tall / 2 + y, z + 0.044] })
  }

  // a jar and two bottles, so the top is not empty
  const shelf = [-W / 2 + 0.1, high, 0.02]
  kit.add('glass', disc(0.032, 0.045, 0.006, 24), { at: shelf })
  kit.add('handles', disc(0.034, 0.014, 0.004, 24), { at: [shelf[0], high + 0.045, shelf[2]] })
  for (const [x, back, tall] of [[0.075, -0.05, 0.085], [0.12, 0.01, 0.06]]) {
    kit.add('glass', board(0.036, tall, 0.022, 0.004), { at: [shelf[0] + x, high + tall / 2, shelf[2] + back] })
    kit.add('handles', disc(0.009, 0.022, 0.002, 16), { at: [shelf[0] + x, high + tall, shelf[2] + back] })
  }

  if (!o.stool || free < 0.34) return
  const [sw, sd, sh] = [Math.min(0.46, free - 0.05), Math.min(0.34, D * 0.74), 0.45]
  const out = D / 2 - sd / 2 + 0.08 // a little pulled out, as if somebody just got up
  kit.add('seat', cushion(sw, 0.09, sd, { round: 0.036, top: 0.018, front: 0.004, side: 0.003, uneven: 0.003 }), { at: [0, sh - 0.045, out] })
  const stool = { add: (part, shape, place) => kit.add(part, shape, { ...place, at: [place.at[0], place.at[1], place.at[2] + out] }) }
  addLegs(stool, 'legs', onLegs ? o.legs : 'block', sh - 0.08, corners(sw, sd, 0.05), 0.03)
}

export default buildDressing
