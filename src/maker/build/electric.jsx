// The electric things of a house in Pakistan: lights on the ceiling and the
// wall, switchboards, and the box with the breakers.
//
// Everything on the ceiling is built with its top at the full height, and
// everything on a wall with its back at -depth / 2.

import { bar, board, disc, hoop, outline, slab, softProfile, tube, turned } from '../shapes.jsx'

const FRONT = [90, 0, 0] // turns what stands on y = 0 so that it stands out of a wall
const ringOf = (count, make) => Array.from({ length: count }, (_, i) => make((i / count) * Math.PI * 2, i))

// ---------- lights ----------

// The curved glass of a flat light, seen from below: lowest in the middle
const lens = (r, h) => turned([...Array.from({ length: 13 }, (_, i) => [Math.sin((i / 24) * Math.PI) * r, h - Math.cos((i / 24) * Math.PI) * h]), [0, h]], 64)

const ceilingLights = {
  // Round and square: the light floats a finger below the ceiling on a
  // smaller plate, with a thin metal line around its glass.
  round: (kit, { W, H }) => {
    const r = W / 2
    kit.add('base', disc(r * 0.72, 0.012, 0.002), { at: [0, H - 0.012, 0] })
    kit.add('base', turned(softProfile([[0, 0.016], [r - 0.002, 0.016], [r - 0.002, H - 0.01], [0, H - 0.01]], 0.004), 72))
    kit.add('ring', turned([[r - 0.012, 0.008], [r - 0.003, 0.008], [r, 0.011], [r, 0.018], [r - 0.012, 0.018], [r - 0.012, 0.008]], 72))
    kit.add('shade', lens(r - 0.011, 0.016))
  },
  square: (kit, { W, D, H }) => {
    kit.add('base', slab(outline('rect', W * 0.72, D * 0.72, 0.02), 0.012, 0.002), { at: [0, H - 0.012, 0] })
    kit.add('base', slab(outline('rect', W - 0.004, D - 0.004, 0.028), H - 0.026, 0.004), { at: [0, 0.016, 0] })
    kit.add('ring', slab(outline('rect', W, D, 0.03), 0.01, 0.003), { at: [0, 0.008, 0] })
    kit.add('shade', slab(outline('rect', W - 0.022, D - 0.022, 0.02), 0.014, 0.007))
  },
  // a small can whose lamp sits deep inside, so it does not blind anybody
  spot: (kit, { W, H }) => {
    const r = W / 2
    const deep = H * 0.34
    kit.add('base', turned([[0, deep], [r * 0.62, deep], [r - 0.005, 0.002], [r - 0.002, 0], [r, 0.002], [r, H - 0.002], [r - 0.002, H], [0, H]], 48))
    kit.add('ring', hoop(W - 0.004, W - 0.004, 0.005), { at: [0, 0.004, 0] })
    kit.add('shade', disc(r * 0.56, 0.006, 0.002, 36), { at: [0, deep - 0.005, 0] })
  },
  // a thin hoop of light on three arms
  ring: (kit, { W, H }) => {
    const r = W / 2
    const wide = Math.min(0.045, r * 0.3)
    kit.add('base', turned([[r - wide, 0.011], [r - 0.002, 0.011], [r, 0.013], [r, 0.034], [r - 0.002, 0.036], [r - wide + 0.002, 0.036], [r - wide, 0.034], [r - wide, 0.011]], 84))
    kit.add('shade', turned([[r - wide + 0.005, 0.012], [r - wide + 0.007, 0.004], [r - wide / 2, 0], [r - 0.007, 0.004], [r - 0.005, 0.012], [r - wide + 0.005, 0.012]], 84))
    kit.add('ring', disc(Math.min(0.07, r * 0.36), 0.028, 0.005), { at: [0, H - 0.028, 0] })
    for (const [x, z] of ringOf(3, (a) => [Math.cos(a), Math.sin(a)])) {
      const end = r - wide / 2
      kit.add('ring', tube([[0, H - 0.016, 0], [x * end * 0.55, H - 0.02, z * end * 0.55], [x * end * 0.93, Math.min(H - 0.02, 0.055), z * end * 0.93], [x * end, 0.03, z * end]], 0.009))
    }
  },
}

export const buildCeilingLight = (kit, { width: W, depth: D, height: H, options: o }) => ceilingLights[o.style](kit, { W, D, H })

// The long light high on the wall
export const buildTubeLight = (kit, { width: W, height: H, depth: D, options: o }) => {
  const back = -D / 2
  if (o.style === 'tube') {
    // the old kind: a round tube between two holders, on a tin channel
    kit.add('base', board(W - 0.02, H * 0.46, D * 0.42, 0.005), { at: [0, H * 0.72, back + D * 0.21] })
    const [y, z] = [H * 0.3, D * 0.2]
    const thick = Math.min(H, D) * 0.4
    for (const s of [-1, 1]) {
      kit.add('base', board(0.02, H, D * 0.96, 0.006), { at: [s * (W / 2 - 0.01), H / 2, 0] })
      kit.add('ring', tube([[s * (W / 2 - 0.018), y, z], [s * (W / 2 - 0.045), y, z]], thick * 1.04))
    }
    kit.add('shade', tube([[-W / 2 + 0.04, y, z], [W / 2 - 0.04, y, z]], thick))
    kit.add('ring', disc(0.009, 0.014, 0.002, 20), { at: [W * 0.36, H * 0.74, back + D * 0.41], turn: FRONT }) // the starter
    return
  }
  // the LED batten: a slim rail with a half round glass
  kit.add('base', board(W, H, D * 0.44, 0.006), { at: [0, H / 2, back + D * 0.22] })
  kit.add('shade', bar([[-W / 2 + 0.012, H / 2, back + D * 0.52], [W / 2 - 0.012, H / 2, back + D * 0.52]], H * 0.84, D * 0.92, { side: [0, 1, 0], round: true }))
  for (const s of [-1, 1]) {
    kit.add('base', board(0.018, H, D * 0.96, 0.007), { at: [s * (W / 2 - 0.009), H / 2, -D * 0.02] })
    kit.add('ring', board(0.004, H * 0.96, D * 0.95, 0.001), { at: [s * (W / 2 - 0.021), H / 2, -D * 0.015] })
  }
}

const wallLights = {
  // a bulb in its holder, on a round block: the light of every veranda
  bulb: (kit, { W, H, D }) => {
    const k = Math.min(H / 0.17, D / 0.16)
    const y = H - W / 2
    const from = -D / 2
    kit.add('base', turned(softProfile([[0, 0], [W / 2, 0], [W / 2 - 0.004, 0.018], [0, 0.018]], 0.005), 48), { at: [0, y, from], turn: FRONT })
    // the holder and the bulb point forwards and down
    const [cos, sin] = [-0.6, 0.8]
    const turn = [180 - (Math.atan2(sin, -cos) * 180) / Math.PI, 0, 0]
    const along = (far) => [0, y + cos * far * k, from + 0.012 + sin * far * k]
    kit.add('ring', turned(softProfile([[0, 0], [0.021, 0], [0.021, 0.012], [0.0175, 0.018], [0.0175, 0.036], [0.02, 0.04], [0.02, 0.046], [0, 0.046]], 0.002), 36), { at: along(0), turn, size: k })
    kit.add('base', turned(softProfile([[0, 0], [0.0145, 0], [0.0145, 0.014], [0.024, 0.036], [0.0292, 0.052], [0, 0.052]], 0.004), 40), { at: along(0.043), turn, size: k })
    const glass = Array.from({ length: 12 }, (_, i) => [Math.cos((i / 22) * Math.PI) * 0.0305, 0.004 + Math.sin((i / 22) * Math.PI) * 0.036])
    kit.add('shade', turned([[0, 0], [0.0288, 0], ...glass, [0, 0.04]], 40), { at: along(0.094), turn, size: k })
  },
  // a ribbed drum that lights the wall above and below it
  updown: (kit, { W, H, D }) => {
    const r = W / 2 - 0.003
    const z = D / 2 - W / 2
    kit.add('ring', board(W * 0.56, H * 0.5, 0.012, 0.004), { at: [0, H / 2, -D / 2 + 0.006] })
    kit.add('ring', board(0.024, 0.03, D - W + 0.03, 0.004), { at: [0, H / 2, -D / 2 + (D - W + 0.03) / 2] })
    kit.add('base', turned([[0, 0.006], [r - 0.004, 0.006], [r - 0.004, H - 0.006], [0, H - 0.006]], 48), { at: [0, 0, z] })
    for (const [x, by] of ringOf(26, (a) => [Math.cos(a) * (r - 0.003), Math.sin(a) * (r - 0.003)])) kit.add('base', tube([[x, 0.012, z + by], [x, H - 0.012, z + by]], 0.0085))
    for (const y of [0.007, H - 0.007]) kit.add('ring', hoop(W - 0.007, W - 0.007, 0.007), { at: [0, y, z] })
    kit.add('shade', disc(r - 0.006, 0.006, 0.002), { at: [0, 0.002, z] })
    kit.add('shade', disc(r - 0.006, 0.006, 0.002), { at: [0, H - 0.008, z] })
  },
  // a milk glass ball on a bent arm
  globe: (kit, { W, H, D }) => {
    const r = W / 2
    const z = D / 2 - r
    const low = H - W // where the ball begins
    kit.add('base', turned(softProfile([[0, 0], [0.042, 0], [0.038, 0.012], [0.014, 0.018], [0, 0.018]], 0.003), 40), { at: [0, low * 0.62 + 0.01, -D / 2], turn: FRONT })
    kit.add('base', tube([[0, low * 0.62 + 0.01, -D / 2 + 0.01], [0, low * 0.5, (z - D / 2) * 0.62], [0, 0.012, z - 0.022], [0, 0.02, z - 0.003], [0, low, z]], 0.011))
    kit.add('base', turned(softProfile([[0, 0], [0.012, 0], [r * 0.52, 0.02], [r * 0.54, 0.028], [0, 0.028]], 0.003), 40), { at: [0, low - 0.012, z] })
    const skin = Array.from({ length: 41 }, (_, i) => [Math.sin((i / 40) * Math.PI) * r, r - Math.cos((i / 40) * Math.PI) * r])
    kit.add('shade', turned(skin, 72), { at: [0, low, z] })
  },
}

export const buildWallLight = (kit, { width: W, height: H, depth: D, options: o }) => wallLights[o.style](kit, { W, H, D })

// ---------- switchboards ----------

// Each function puts one thing on the board, in the middle of a field that is
// w wide and h high. z is the face of the plate.
const onBoard = {
  // a slim rocker in a dark gap, leaning in or out, with a tiny light
  key: (kit, { x, y, z, w, h, i }) => {
    const lean = (i * 5) % 3 === 1 ? 4.5 : -4.5 // some are on, most are off
    const [kw, kh] = [Math.min(w - 0.004, 0.05), h - 0.008]
    kit.add('holes', board(kw + 0.0022, kh + 0.0022, 0.003, 0.0012), { at: [x, y, z] })
    kit.add('keys', board(kw, kh, 0.009, 0.0026, 0.02), { at: [x, y, z + 0.0035], turn: [lean, 0, 0] })
    const up = kh * 0.32
    kit.add('lamp', board(Math.min(0.009, kw * 0.4), 0.0022, 0.0014, 0.0005), { at: [x, y + up, z + 0.008 + Math.sin((lean * Math.PI) / 180) * up], turn: [lean, 0, 0] })
  },
  // a round socket with a rim: earth on top, below it the two pins, each a
  // round hole with a slot, so that both kinds of plugs go in
  socket: (kit, { x, y, z, w, h, big }) => {
    const r = Math.min(w, h) / 2 - 0.004
    const k = (r / 0.029) * (big ? 1.12 : 1)
    kit.add('keys', turned([[0, 0], [r, 0], [r, 0.0045], [r - 0.0018, 0.006], [r - 0.004, 0.0055], [r - 0.0065, 0.002], [0, 0.002]], 56), { at: [x, y, z - 0.0005], turn: FRONT })
    kit.add('trim', hoop(r * 2 + 0.001, r * 2 + 0.001, 0.002), { at: [x, y, z + 0.001], turn: FRONT })
    const hole = (shape, across, up) => kit.add('holes', shape, { at: [x + across * k, y + up * k, z + 0.0014], turn: FRONT })
    hole(disc(0.0042 * k, 0.0007, 0.0002, 24), 0, 0.0125)
    for (const s of [-1, 1]) {
      hole(disc(0.0031 * k, 0.0007, 0.0002, 24), s * 0.0098, -0.0075)
      kit.add('holes', board(0.0022 * k, 0.0125 * k, 0.0007, 0.0002), { at: [x + s * 0.0098 * k, y - 0.0075 * k, z + 0.00175] })
    }
  },
  // the regulator of the fan: a knob in a circle of dots that grow
  dial: (kit, { x, y, z, w, h }) => {
    const r = Math.min(w, h) / 2 - 0.003
    const knob = r * 0.68
    kit.add('trim', disc(knob + 0.0025, 0.003, 0.001), { at: [x, y, z - 0.0005], turn: FRONT })
    kit.add('keys', turned(softProfile([[0, 0], [knob, 0], [knob * 0.93, 0.015], [0, 0.015]], 0.003), 56), { at: [x, y, z], turn: FRONT })
    const at = (deg, far) => [x + Math.sin((deg * Math.PI) / 180) * far, y + Math.cos((deg * Math.PI) / 180) * far]
    for (let i = 0; i < 9; i++) kit.add('holes', disc(0.0006 + i * 0.00011, 0.0008, 0.0002, 14), { at: [...at(-132 + i * 33, r * 0.94), z - 0.0003], turn: FRONT })
    const point = 33
    kit.add('trim', board(0.0024, knob * 0.5, 0.0014, 0.0005), { at: [...at(point, knob * 0.62), z + 0.0152], turn: [0, 0, -point] })
  },
  // two places to charge a phone
  usb: (kit, { x, y, z, w, h }) => {
    kit.add('holes', board(w - 0.0048, h * 0.72 + 0.0022, 0.003, 0.0012), { at: [x, y, z] })
    kit.add('keys', board(w - 0.007, h * 0.72, 0.005, 0.0024), { at: [x, y, z + 0.001] })
    kit.add('holes', board(Math.min(0.013, w * 0.44), 0.0058, 0.0008, 0.0002), { at: [x, y + h * 0.15, z + 0.0035] })
    kit.add('holes', slab(outline('rect', Math.min(0.0095, w * 0.34), 0.0036, 0.0017), 0.0008, 0.0002), { at: [x, y - h * 0.15, z + 0.0031], turn: FRONT })
  },
}

// What is on each board, row by row from the top. A number is how many
// fields wide a thing is.
const keys = (count) => Array.from({ length: count }, () => ['key', 1])
const boards = {
  wide: [[...keys(6)], [['socket', 2], ['dial', 2], ['socket', 2]]],
  small: [[...keys(3)], [['socket', 2], ['usb', 1]]],
  light: [[...keys(2)]],
  power: [[['socket', 1.45, true], ['key', 1]]],
}

// The box with the breakers, behind a smoked window
const breakerBox = (kit, { W, H, D }) => {
  const back = -D / 2
  const deep = D * 0.8
  const [w, h] = [W * 0.82, H * 0.56] // the window
  const y = H * 0.53
  const face = back + deep
  kit.add('plate', board(W, H, deep, 0.008), { at: [0, H / 2, back + deep / 2] })
  kit.add('holes', board(w, h, 0.004, 0.001), { at: [0, y, face] })
  // one wide main breaker, then the small ones
  const count = Math.max(4, Math.round((w - 0.03) / 0.0215))
  const step = (w - 0.03) / count
  for (let i = 0; i < count; i++) {
    const main = i === 0
    if (i === 1) continue // the main one covers two places
    const x = -(w - 0.03) / 2 + step * (i + (main ? 1 : 0.5))
    const wide = step * (main ? 2 : 1) - 0.0014
    kit.add('keys', board(wide, h * 0.74, 0.007, 0.0015), { at: [x, y, face + 0.004] })
    kit.add('keys', board(wide, h * 0.34, 0.006, 0.0015), { at: [x, y, face + 0.0085] })
    kit.add(main ? 'main' : 'holes', board(wide * 0.62, h * 0.12, 0.009, 0.001), { at: [x, y + h * 0.04, face + 0.0125], turn: [-14, 0, 0] })
  }
  // the door: a frame around the smoked glass, with a catch
  const [front, frame] = [D - deep, 0.012]
  for (const s of [-1, 1]) {
    kit.add('plate', board(frame, h + frame * 2, front, 0.003), { at: [s * (w / 2 + frame / 2), y, face + front / 2 - 0.001] })
    kit.add('plate', board(w + frame * 2, frame, front, 0.003), { at: [0, y + s * (h / 2 + frame / 2), face + front / 2 - 0.001] })
  }
  kit.add('glass', board(w + 0.002, h + 0.002, 0.002, 0.0005), { at: [0, y, D / 2 - 0.004] })
  kit.add('trim', board(0.034, 0.007, 0.006, 0.002), { at: [0, y - h / 2 - frame / 2, D / 2 - 0.002] })
  kit.add('trim', board(W * 0.3, 0.012, 0.0016, 0.0005), { at: [0, H * 0.105, face + 0.0004] }) // the name plate
}

export const buildSwitchboard = (kit, { width: W, height: H, depth: D, options: o }) => {
  if (o.layout === 'breakers') {
    breakerBox(kit, { W, H, D })
    return
  }
  // a thin metal edge around the plate, which stands out a little further
  const back = -D / 2
  kit.add('trim', slab(outline('rect', W, H, 0.011), 0.007, 0.002), { at: [0, H / 2, back], turn: FRONT })
  kit.add('plate', slab(outline('rect', W - 0.0045, H - 0.0045, 0.009), 0.012, 0.003), { at: [0, H / 2, back], turn: FRONT })
  const z = back + 0.012
  const edge = Math.min(0.017, W * 0.115)
  const rows = boards[o.layout]
  const high = (H - edge * 2) / rows.length
  rows.forEach((row, r) => {
    const whole = row.reduce((sum, [, fields]) => sum + fields, 0)
    const unit = (W - edge * 2) / whole
    let x = -W / 2 + edge
    row.forEach(([name, fields, big], i) => {
      const w = unit * fields
      onBoard[name](kit, { x: x + w / 2, y: H - edge - high * (r + 0.5), z, w, h: high, i: i + r, big })
      x += w
    })
  })
}
