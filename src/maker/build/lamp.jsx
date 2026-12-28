// Lamps. The shade glows by itself (see "paper" in materials.jsx); the light
// it throws into the room is added where the room is built, because a
// graphics card can only handle a few lights at a time.

import { bar, board, disc, roundProfile, softProfile, tube, turned } from '../shapes.jsx'

// An open cone with a real thickness, so it can be looked into
const shade = (low, high, h) => turned([[low - 0.003, 0], [low, 0], [high, h], [high - 0.003, h], [low - 0.003, 0]], 48)

// A thin lid just below the upper edge. From above, a lamp is a bright disc
// and not a bucket with a hole in it. A rod from the height `from` carries it
// and the shade, with a small knob on top.
const addLid = (kit, r, y, from) => {
  kit.add('shade', disc(r - 0.002, 0.003, 0.001), { at: [0, y - 0.016, 0] })
  kit.add('base', tube([[0, from, 0], [0, y - 0.01, 0]], 0.007))
  kit.add('base', disc(0.011, 0.007, 0.002, 20), { at: [0, y - 0.013, 0] })
}

// Half a ball with a thin wall, open at the bottom
const dome = (r, h) => {
  const arc = (k) => Array.from({ length: 15 }, (_, i) => [Math.cos((i / 14) * (Math.PI / 2)) * (r - k), Math.sin((i / 14) * (Math.PI / 2)) * (h - k)])
  return [...arc(0), ...arc(0.004).toReversed(), [r, 0]]
}

// The bulb inside, which is what you see from below. Under a shade that hangs
// it has a socket, up to the height `top`.
const addBulb = (kit, x, y, z, top, size = 1) => {
  kit.add('shade', turned([[0, 0], [0.02, 0.006], [0.031, 0.03], [0.026, 0.055], [0.014, 0.075], [0, 0.08]], 20), { at: [x, y, z], size })
  if (top > y + 0.07) kit.add('base', tube([[x, y + 0.064, z], [x, top, z]], 0.028))
}

export const buildFloorLamp = (kit, { width: W, height: H, options: o }) => {
  const r = W / 2
  if (o.style === 'arc') {
    // a heavy foot and a long arm that hangs over the sofa
    const [from, to] = [-W / 2 + 0.16, W / 2 - 0.17]
    kit.add('base', disc(0.16, 0.05, 0.006), { at: [from, 0, 0] })
    // straight up, then part of an ellipse that ends above the shade
    const [low, high, end] = [H * 0.46, H - 0.011, (40 * Math.PI) / 180]
    const wide = (to - from) / (1 + Math.cos(end))
    const drop = low + Math.sin(end) * (high - low)
    const arm = Array.from({ length: 30 }, (_, i) => Math.PI - (i / 29) * (Math.PI - end)).map((angle) => [from + wide * (1 + Math.cos(angle)), low + Math.sin(angle) * (high - low), 0])
    kit.add('base', tube([[from, 0.04, 0], [from, low * 0.5, 0], ...arm], 0.022, { steps: 110 }))
    kit.add('base', turned([[0, 0], [0.03, 0.002], [0.03, 0.012], [0.015, 0.022], [0.014, 0.046], [0, 0.05]], 24), { at: [to, drop - 0.036, 0] })
    kit.add('shade', turned(dome(0.17, 0.156), 48), { at: [to, drop - 0.186, 0] })
    addBulb(kit, to, drop - 0.166, 0, drop - 0.036)
    return
  }
  const shadeH = Math.min(0.3, H * 0.19)
  const low = H - shadeH
  if (o.style === 'tripod') {
    for (let i = 0; i < 3; i++) {
      const angle = ((i * 120 + 30) * Math.PI) / 180
      kit.add('base', bar([[Math.cos(angle) * r * 1.02, 0, Math.sin(angle) * r * 1.02], [Math.cos(angle) * 0.03, low - 0.06, Math.sin(angle) * 0.03]], [0.022, 0.032], [0.022, 0.032], { round: true }))
    }
    kit.add('base', disc(0.05, 0.03, 0.006), { at: [0, low - 0.09, 0] })
    kit.add('base', tube([[0, low - 0.07, 0], [0, low + 0.07, 0]], 0.014))
  } else {
    kit.add('base', turned(softProfile([[0, 0], [r * 0.72, 0], [r * 0.72, 0.016], [r * 0.2, 0.026], [0.014, 0.05], [0, 0.05]], 0.008), 44))
    kit.add('base', tube([[0, 0.03, 0], [0, low + 0.08, 0]], 0.02))
    kit.add('base', turned([[0, 0], [0.016, 0.006], [0.02, 0.02], [0.016, 0.034], [0, 0.04]], 20), { at: [0, low - 0.05, 0] })
  }
  kit.add('shade', shade(r, r * 0.72, shadeH), { at: [0, low, 0] })
  addLid(kit, r * 0.72, H, low + 0.15)
  addBulb(kit, 0, low + 0.08, 0)
}

export const buildTableLamp = (kit, { width: W, height: H, options: o }) => {
  const r = W / 2
  const shadeH = H * 0.42
  const low = H - shadeH
  if (o.style === 'column') {
    kit.add('base', disc(r * 0.5, 0.016, 0.004), {})
    kit.add('base', tube([[0, 0.01, 0], [0, low + 0.05, 0]], 0.02))
  } else {
    // a vase shaped foot
    const k = r * 0.62
    kit.add('base', turned([[0, 0], ...roundProfile([[k * 0.6, 0], [k * 0.66, 0.012], [k * 0.92, low * 0.2], [k, low * 0.42], [k * 0.72, low * 0.7], [k * 0.26, low * 0.88], [0.013, low * 0.96], [0.012, low + 0.05]]), [0, low + 0.05]], 40))
  }
  kit.add('shade', shade(r, r * 0.7, shadeH), { at: [0, low, 0] })
  // the bulb of a very small lamp is smaller too, or it would look out
  const bulb = Math.min(1, (shadeH - 0.08) / 0.08)
  addLid(kit, r * 0.7, H, low + 0.05 + bulb * 0.07)
  addBulb(kit, 0, low + 0.05, 0, 0, bulb)
}

// A hanging lamp: the piece is as high as its cord is long
export const buildPendant = (kit, { width: W, height: H, options: o }) => {
  const r = W / 2
  const h = o.style === 'globe' ? W : W * 0.55
  kit.add('base', disc(0.05, 0.02, 0.005), { at: [0, H - 0.02, 0] })
  kit.add('base', tube([[0, H - 0.01, 0], [0, h - 0.02, 0]], 0.005))
  kit.add('base', turned(softProfile([[0, 0], [0.026, 0], [0.02, 0.05], [0, 0.056]], 0.006), 24), { at: [0, h - 0.03, 0] })
  if (o.style === 'globe') {
    const ball = Array.from({ length: 19 }, (_, i) => [Math.sin((i / 18) * Math.PI) * r, r - Math.cos((i / 18) * Math.PI) * r])
    kit.add('shade', turned(ball, 44))
  } else if (o.style === 'cage') {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      const at = (k, y) => [Math.cos(a) * r * k, y, Math.sin(a) * r * k]
      kit.add('base', tube([at(0.7, 0), at(1, h * 0.4), at(0.6, h * 0.82), at(0.1, h)], 0.005))
    }
    addBulb(kit, 0, h * 0.35, 0, h)
  } else {
    kit.add('base', turned(dome(r, h), 48))
    addBulb(kit, 0, h * 0.25, 0, h - 0.006)
  }
}

// A ceiling fan, in every room of every house here. The piece hangs from
// the ceiling, so its height is the length of the rod.
export const buildFan = (kit, { width: W, height: H }) => {
  kit.add('base', turned(softProfile([[0, 0], [0.05, 0], [0.066, 0.03], [0.03, 0.07], [0, 0.07]], 0.01), 32), { at: [0, H - 0.07, 0] })
  kit.add('base', tube([[0, H - 0.05, 0], [0, 0.12, 0]], 0.022))
  kit.add('base', turned(softProfile([[0, 0], [0.05, 0], [0.1, 0.02], [0.13, 0.05], [0.13, 0.085], [0.09, 0.115], [0.04, 0.135], [0, 0.14]], 0.012), 40))
  for (let i = 0; i < 3; i++) {
    const turn = [0, i * 120 + 14, 0]
    kit.add('base', board(0.12, 0.006, 0.035, 0.002), { at: [Math.cos((turn[1] * Math.PI) / 180) * 0.17, 0.06, -Math.sin((turn[1] * Math.PI) / 180) * 0.17], turn })
    // the blade is slightly twisted, or it would not move any air
    const blade = board(W / 2 - 0.2, 0.005, 0.13, 0.002, 0.08)
    const { position } = blade.attributes
    for (let k = 0; k < position.count; k++) {
      const far = position.getX(k) / (W / 2) + 0.5
      position.setY(k, position.getY(k) + position.getZ(k) * (0.24 - far * 0.1))
      position.setZ(k, position.getZ(k) * (0.82 + far * 0.24))
    }
    blade.deleteAttribute('normal')
    const reach = 0.2 + (W / 2 - 0.2) / 2
    kit.add('blades', blade, { at: [Math.cos((turn[1] * Math.PI) / 180) * reach, 0.06, -Math.sin((turn[1] * Math.PI) / 180) * reach], turn })
  }
}
