// Chairs with a visible frame: dining chairs, cane and lounge armchairs,
// rocking chairs, stools and office chairs.
//
// The back legs and the posts of the back are one bent bar, as in a real
// chair, so the back leans and the feet stand out a little.

import { bar, bend, board, cushion, disc, hoop, piping, taperedLeg, tube, tufted } from '../shapes.jsx'

// A flat sheet of cane or cloth between the posts, slightly hollow
const sheet = (w, h, hollow = 0.018) => {
  const flat = board(w, h, 0.006, 0.002, 0.06)
  const { position } = flat.attributes
  for (let i = 0; i < position.count; i++) {
    const [a, b] = [(position.getX(i) / w) * 2, (position.getY(i) / h) * 2]
    position.setZ(i, position.getZ(i) - hollow * (1 - a * a) * (1 - b * b))
  }
  flat.deleteAttribute('normal')
  return flat
}

// What fills the back between the two posts. at(y) gives the z of the posts
// at height y; the posts stand w apart. The top rail bends backwards by `bow`
// in its middle, and what stands under it follows.
const addBack = (kit, style, w, low, high, at, lean, bow) => {
  const h = high - low
  const middle = (low + high) / 2
  const z = at(middle)
  const turn = [-lean, 0, 0]
  if (style === 'padded' || style === 'tufted') {
    const made = style === 'tufted' ? tufted(w + 0.02, h, 0.06, { across: 0.13, down: 0.12, deep: 0.02, round: 0.026 }) : { geometry: cushion(w + 0.02, h, 0.055, { round: 0.026, top: 0.004, front: 0.014, uneven: 0.002 }), buttons: [] }
    kit.add('seat', made.geometry, { at: [0, middle, z + 0.006], turn })
    kit.add('seat', piping(w + 0.008, h - 0.012, 0.024, 0.006), { at: [0, middle, z + 0.03], turn: [90 - lean, 0, 0] })
  } else if (style === 'cane') {
    kit.add('cane', sheet(w - 0.03, h - 0.03), { at: [0, middle, z], turn })
    // the thin frame the cane is glued into
    for (const y of [low, high]) kit.add('frame', bar([[-w / 2, y, at(y)], [w / 2, y, at(y)]], 0.026, 0.02, { side: [0, 1, 0] }))
    for (const x of [-1, 1]) kit.add('frame', bar([[x * (w / 2 - 0.01), low, at(low)], [x * (w / 2 - 0.01), high, at(high)]], 0.022, 0.018))
  } else if (style === 'ladder') {
    for (let i = 0; i < 3; i++) {
      const y = low + h * (0.12 + i * 0.36)
      kit.add('frame', bar([[-w / 2, y, at(y)], [0, y + 0.006, at(y) - 0.022], [w / 2, y, at(y)]], 0.06, 0.013, { side: [0, 1, 0] }))
    }
  } else if (style === 'cross') {
    for (const x of [-1, 1]) kit.add('frame', bar([[x * w / 2, low, at(low)], [0, middle, at(middle) - 0.012], [-x * w / 2, high, at(high)]], 0.032, 0.013))
  } else {
    // thin round spindles or a few upright boards, between a rail above the
    // seat and the top rail
    const thin = style === 'spindle'
    const count = thin ? Math.round(w / 0.055) - 1 : 4
    kit.add('frame', bar([[-w / 2 - 0.012, low, at(low)], [0, low, at(low) - bow], [w / 2 + 0.012, low, at(low)]], 0.036, 0.018, { side: [0, 1, 0] }))
    for (let i = 0; i < count; i++) {
      const x = w * ((thin ? (i + 1) / (count + 1) : (i + 0.5) / count) - 0.5)
      const behind = (y) => at(y) - bow * (1 - ((x * 2) / w) ** 2)
      const end = high + 0.025
      const line = [[x, low, behind(low)], [x, middle, behind(middle) - 0.005], [x, end, behind(end)]]
      kit.add('frame', thin ? tube(line, 0.0125) : bar(line, 0.045, 0.012))
    }
  }
}

// The seat, resting on the rails between the legs
const addSeat = (kit, style, w, d, top) => {
  if (style === 'cane') {
    for (const [x, z, long, turn] of [[0, d / 2 - 0.02, w, 0], [0, -d / 2 + 0.02, w, 0], [w / 2 - 0.02, 0, d, 90], [-w / 2 + 0.02, 0, d, 90]]) kit.add('frame', board(long, 0.028, 0.042, 0.008), { at: [x, top - 0.014, z], turn: [0, turn, 0] })
    kit.add('cane', sheet(w - 0.05, d - 0.05, 0.012), { at: [0, top - 0.008, 0], turn: [-90, 0, 0] })
  } else if (style === 'wood') {
    // two shallow hollows, like the seat of a good wooden chair
    const seat = board(w, 0.032, d, 0.012, 0.03)
    const { position } = seat.attributes
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) < 0) continue
      const [a, c] = [(position.getX(i) / w) * 2, (position.getZ(i) / d) * 2]
      position.setY(i, position.getY(i) - 0.009 * Math.max(0, 1 - a * a) * Math.max(0, 1 - (c + 0.15) ** 2))
    }
    seat.deleteAttribute('normal')
    kit.add('frame', seat, { at: [0, top - 0.016, 0] })
  } else {
    kit.add('seat', cushion(w, 0.075, d, { round: 0.034, top: 0.02, front: 0.004, side: 0.003, uneven: 0.003 }), { at: [0, top - 0.045, 0] })
    kit.add('seat', piping(w - 0.004, d - 0.004, 0.034, 0.007), { at: [0, top - 0.07, 0] })
  }
}

const buildChair = (kit, { width: W, depth: D, height: H, options: o }) => {
  const seatTop = 0.465
  const post = 0.032
  const metal = o.legs === 'metal'
  const halfW = W / 2 - post / 2
  const front = D / 2 - post / 2 - 0.01
  const back = -D / 2 + 0.09
  const lean = 9
  // where the back posts are at a given height: straight up to the seat,
  // then leaning back
  const slope = Math.tan((lean * Math.PI) / 180)
  const at = (y) => (y < seatTop ? back - 0.05 * (1 - y / seatTop) ** 2 : back - (y - seatTop) * slope)

  const inside = o.arms ? halfW - 0.005 : halfW - 0.012
  // the rails carry the seat, and a padded seat is thicker than a wooden one
  const railY = seatTop - (o.seat === 'padded' ? 0.088 : 0.058)
  for (const side of [-1, 1]) {
    const x = side * inside
    const line = [0, 0.2, seatTop, (seatTop + H) / 2, H - 0.01].map((y) => [x, y, at(y)])
    kit.add('frame', metal ? tube(line, 0.02) : bar(line, [post, post * 0.8], [0.026, 0.024]))
    // front legs, the ones of an armchair carry the arm as well
    const armY = 0.66
    if (o.arms) {
      kit.add('frame', bar([[x, 0, front], [x, seatTop, front], [x, armY, front - 0.03]], [0.03, 0.028], 0.032))
      kit.add('frame', bar([[x, armY + 0.012, at(armY) - 0.005], [x + side * 0.012, armY + 0.022, 0], [x + side * 0.006, armY + 0.006, front + 0.035]], [0.034, 0.052], 0.022))
    } else {
      kit.add('frame', metal ? taperedLeg(seatTop - 0.05, 0.011, 0.009) : taperedLeg(seatTop - 0.05, 0.019, 0.012), { at: [x, 0, front], turn: [-3, 0, side * 2] })
    }
    // the rail that joins the front and back leg under the seat
    kit.add('frame', board(0.02, 0.055, front - back, 0.004), { at: [x, railY, (front + back) / 2] })
    if (o.rockers) {
      kit.add('frame', bar([[x, 0.075, -D / 2 - 0.1], [x, 0.012, -D * 0.2], [x, 0.008, D * 0.15], [x, 0.06, D / 2 + 0.06]], 0.028, 0.034))
    }
  }
  for (const z of [front, back]) kit.add('frame', board(inside * 2, 0.055, 0.02, 0.004), { at: [0, railY, z] })

  // the top rail, bending backwards to follow the shoulders
  const top = H - 0.035
  const bow = 0.028
  if (o.back !== 'padded' && o.back !== 'tufted') {
    kit.add('frame', bar([[-inside - 0.012, top, at(top)], [0, top + 0.012, at(top) - bow], [inside + 0.012, top, at(top)]], 0.062, 0.02, { side: [0, 1, 0] }))
  }
  const low = seatTop + (o.back === 'cane' ? 0.09 : 0.07)
  const isPadded = o.back === 'padded' || o.back === 'tufted'
  if (o.back !== 'none') addBack(kit, o.back, inside * 2 - (isPadded ? -0.02 : 0.03), isPadded ? seatTop + 0.05 : low, isPadded ? H : top - 0.035, at, lean, bow)
  addSeat(kit, o.seat, inside * 2 + (o.seat === 'padded' ? 0.02 : 0), front - back + 0.05, seatTop + (o.seat === 'padded' ? 0.01 : 0))
}

// A low armchair with a wide wooden frame and loose cushions
export const buildLounge = (kit, { width: W, depth: D, height: H, options: o }) => {
  const seatTop = 0.42
  const x0 = W / 2 - 0.03
  const lean = 19
  const slope = Math.tan((lean * Math.PI) / 180)
  const [front, back] = [D / 2 - 0.06, -D / 2 + 0.24]
  for (const side of [-1, 1]) {
    const x = side * x0
    kit.add('frame', bar([[x, 0, front + 0.02], [x, 0.3, front - 0.005], [x, 0.565, front - 0.035]], 0.034, [0.03, 0.04]))
    kit.add('frame', bar([[x, 0, back - 0.13], [x, 0.3, back - 0.05], [x, 0.545, back - 0.02]], 0.034, [0.028, 0.038]))
    // the paddle shaped arm
    kit.add('frame', bar([[x, 0.54, back - 0.09], [x, 0.578, (front + back) / 2], [x, 0.572, front + 0.03]], [0.046, 0.075], 0.024))
    kit.add('frame', board(0.024, 0.06, front - back + 0.06, 0.006), { at: [x, 0.31, (front + back) / 2 - 0.02], turn: [5, 0, 0] })
  }
  for (const [y, z] of [[0.335, front - 0.03], [0.285, back - 0.02]]) kit.add('frame', board(W - 0.08, 0.055, 0.026, 0.006), { at: [0, y, z] })
  // the back frame, two leaning posts with slats or cane between them
  const at = (y) => back - (y - 0.3) * slope
  const inner = x0 - 0.05
  for (const side of [-1, 1]) kit.add('frame', bar([[side * inner, 0.26, at(0.26)], [side * inner, (H + 0.26) / 2, at((H + 0.26) / 2) - 0.006], [side * inner, H - 0.02, at(H - 0.02)]], 0.03, 0.026))
  kit.add('frame', bar([[-inner - 0.012, H - 0.03, at(H - 0.03)], [0, H - 0.022, at(H - 0.03) - 0.012], [inner + 0.012, H - 0.03, at(H - 0.03)]], 0.06, 0.022, { side: [0, 1, 0] }))
  addBack(kit, o.back === 'padded' || o.back === 'tufted' ? 'ladder' : o.back, inner * 2 - 0.02, 0.4, H - 0.07, at, lean, 0.012)

  if (o.seat === 'cane') {
    addSeat(kit, 'cane', inner * 2, front - back + 0.03, seatTop - 0.042)
    return
  }
  const deep = front - back + 0.06
  const soft = { round: 0.05, top: 0.028, front: 0.018, uneven: 0.005 }
  kit.add('seat', cushion(inner * 2, 0.13, deep, soft), { at: [0, seatTop - 0.045, (front + back) / 2 + 0.02], turn: [4, 0, 0] })
  if (o.back === 'padded' || o.back === 'tufted') {
    const h = H - seatTop + 0.02
    const middle = seatTop + h / 2 + 0.01
    kit.add('seat', cushion(inner * 2 - 0.01, h, 0.12, { ...soft, front: 0.03, seed: 4 }), { at: [0, middle, at(middle) + 0.08], turn: [-lean, 0, 0] })
  }
}

// Stools and bar stools
export const buildStool = (kit, { width: W, depth: D, height: H, options: o }) => {
  const round = o.shape === 'round'
  const thick = o.seat === 'padded' ? 0.07 : 0.034
  const x = W / 2 - 0.055
  const z = D / 2 - 0.055
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const [tx, tz] = [sx * x * 0.72, sz * z * 0.72]
    const [fx, fz] = [sx * (x + 0.03), sz * (z + 0.03)]
    const metal = o.legs === 'metal'
    kit.add('frame', metal ? tube([[fx, 0, fz], [tx, H - thick, tz]], 0.019) : bar([[fx, 0, fz], [tx, H - thick, tz]], [0.024, 0.034], [0.024, 0.034], { round }))
  }
  // the foot rest, higher up on a bar stool
  const y = H > 0.55 ? 0.24 : H * 0.42
  const k = 1 - (y / H) * 0.32
  const ring = [[1, 0], [0.707, 0.707], [0, 1], [-0.707, 0.707], [-1, 0], [-0.707, -0.707], [0, -1], [0.707, -0.707]]
  if (round) kit.add('frame', tube(ring.map(([a, b]) => [a * x * 1.38 * k, y, b * z * 1.38 * k]), 0.016, { closed: true, steps: 40, side: [0, 1, 0] }))
  else for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) kit.add('frame', bar(ax ? [[ax * x * k, y, -z * k], [ax * x * k, y, z * k]] : [[-x * k, y + 0.03, az * z * k], [x * k, y + 0.03, az * z * k]], 0.022, 0.022))

  if (round) {
    kit.add(o.seat === 'padded' ? 'seat' : 'frame', disc(0.5, thick, o.seat === 'padded' ? 0.05 : 0.016), { at: [0, H - thick, 0], size: [W, 1, D] })
    if (o.seat === 'padded') kit.add('seat', hoop(W - 0.01, D - 0.01, 0.007), { at: [0, H - thick + 0.009, 0] })
  } else addSeat(kit, o.seat, W, D, H)
}

// An office chair on five castors
export const buildOfficeChair = (kit, { width: W, depth: D, height: H, options: o }) => {
  const seatTop = 0.49
  const reach = Math.min(W, D) / 2 - 0.02
  for (let i = 0; i < 5; i++) {
    const angle = ((i * 72 + 90) * Math.PI) / 180
    const [x, z] = [Math.cos(angle), Math.sin(angle)]
    kit.add('legs', bar([[0, 0.105, 0], [x * reach * 0.55, 0.092, z * reach * 0.55], [x * reach, 0.066, z * reach]], [0.05, 0.028], [0.036, 0.02], { side: [-z, 0, x] }))
    for (const s of [-1, 1]) kit.add('wheels', disc(0.027, 0.018, 0.006, 18), { at: [x * reach - z * s * 0.012, 0.027, z * reach + x * s * 0.012], turn: [90, 0, 0] })
  }
  kit.add('legs', disc(0.026, 0.3, 0.003, 20), { at: [0, 0.09, 0] })
  kit.add('wheels', disc(0.036, 0.13, 0.004, 20), { at: [0, 0.1, 0] })
  kit.add('wheels', board(0.24, 0.035, 0.24, 0.01), { at: [0, seatTop - 0.095, 0] })
  kit.add('seat', cushion(W * 0.82, 0.085, D * 0.78, { round: 0.04, top: 0.018, front: 0.012, uneven: 0.003 }), { at: [0, seatTop - 0.045, 0.03] })

  // the back is bent around the sitter and held by one bar behind it
  const h = H - seatTop - 0.07
  const w = W * 0.76
  const backZ = -D * 0.34
  const shell = bend(cushion(w, h, 0.05, { round: 0.024, top: 0.006, front: 0.012, uneven: 0.002 }), 0.62)
  kit.add('seat', shell, { at: [0, seatTop + 0.07 + h / 2, backZ - 0.02], turn: [-10, 0, 0] })
  kit.add('wheels', bar([[0, seatTop - 0.09, -0.06], [0, seatTop - 0.07, backZ - 0.04], [0, seatTop + 0.08, backZ - 0.055], [0, seatTop + 0.07 + h * 0.6, backZ - 0.085]], 0.06, 0.018))
  if (o.arms) {
    for (const side of [-1, 1]) {
      const x = side * W * 0.45
      kit.add('wheels', bar([[side * W * 0.3, seatTop - 0.09, 0], [x, seatTop - 0.05, 0], [x, seatTop + 0.19, 0]], 0.04, 0.018, { side: [0, 0, 1] }))
      kit.add('wheels', cushion(0.07, 0.026, 0.25, { round: 0.012, top: 0.004, uneven: 0 }), { at: [x, seatTop + 0.2, 0.02] })
    }
  }
}

export default buildChair
