// Sofas and upholstered armchairs.
//
// A longer sofa gets more seats, it is not stretched: the number of cushions
// follows from the width. The build goes from the floor up, like in a
// workshop: legs, frame, arms, seat cushions, back cushions, pillows.

import addLegs, { corners } from './legs.jsx'
import { bend, board, cushion, disc, hoop, pillow, piping, tube, tufted } from '../shapes.jsx'

const ARM_WIDTH = { track: 0.17, round: 0.23, rolled: 0.19, slim: 0.1, none: 0 }

// how many seats fit between the arms, 60 to 80 cm each
export const seatsFor = (width, arms) => Math.max(1, Math.round((width - ARM_WIDTH[arms] * 2) / 0.68))

// The rolled arm of a classic sofa: an upright slab with a thick roll on
// top that hangs over the outside. side is -1 for left, 1 for right.
const rolledArm = (kit, side, x, bottom, top, D, w) => {
  const roll = w * 0.52
  const slab = top - bottom - roll
  kit.add('body', cushion(w * 0.76, slab + roll * 0.6, D - 0.02, { round: 0.03, top: 0, front: 0.004, side: 0.006, uneven: 0.002 }), {
    at: [x - side * w * 0.12, bottom + (slab + roll * 0.6) / 2, -0.002],
  })
  const [cx, cy] = [x + side * w * 0.06, top - roll]
  // the roll is a short column laid on its side
  kit.add('body', disc(roll, D - 0.02, 0.022, 36), { at: [cx, cy, -D / 2], turn: [90, 0, 0] })
  // a cord follows the front of the arm, and a covered button closes the roll
  const front = D / 2 - 0.012
  const cord = []
  for (let a = -52; a <= 232; a += 28) {
    const angle = ((side > 0 ? a : 180 - a) * Math.PI) / 180
    cord.push([cx + Math.cos(angle) * roll * 0.98, cy + Math.sin(angle) * roll * 0.98, front - 0.006])
  }
  kit.add('body', tube(cord, 0.009, { side: [0, 0, 1] }))
  kit.add('body', disc(0.022, 0.012, 0.005, 20), { at: [cx, cy, front + 0.002], turn: [90, 0, 0] })
}

const addArm = (kit, style, side, W, D, bottom, top) => {
  const w = ARM_WIDTH[style]
  const x = side * (W / 2 - w / 2)
  const h = top - bottom
  if (style === 'rolled') return rolledArm(kit, side, x, bottom, top, D, w)
  const soft = style === 'round'
  kit.add(
    'body',
    cushion(w, h, D, soft ? { round: w * 0.46, top: 0.014, front: 0.02, side: 0.012, uneven: 0.005 } : { round: 0.028, top: 0.006, front: 0.005, side: 0.004, uneven: 0.002 }),
    { at: [x, bottom + h / 2, 0] }
  )
  // a square arm has a cord sewn along the edge of its front
  if (!soft) kit.add('body', piping(w - 0.012, h - 0.012, 0.026, 0.007), { at: [x, bottom + h / 2, D / 2 - 0.008], turn: [90, 0, 0] })
}

const buildSofa = (kit, { width: W, depth, height: H, options: o }) => {
  // With a chaise the footprint is an L: the sofa itself keeps a normal
  // depth and one seat reaches all the way to the front.
  const D = o.chaise === 'none' ? depth : Math.min(depth, 0.95)
  const back = -depth / 2 + D / 2 // middle of the sofa itself
  const place = (part, shape, at = [0, 0, 0], turn) => kit.add(part, shape, { at: [at[0], at[1], at[2] + back], turn })
  // the same kit for the helpers that add several shapes (legs, arms)
  const shifted = { add: (part, shape, set = {}) => place(part, shape, set.at, set.turn) }

  const leg = o.legs === 'none' ? 0.02 : Math.min(0.15, H * 0.17)
  const armW = ARM_WIDTH[o.arms]
  const seatTop = Math.min(0.46, H * 0.56)
  // a Chesterfield, buttons and rolled arms, has its arms as high as its back
  const chesterfield = o.arms === 'rolled' && o.back === 'tufted'
  const armTop = chesterfield ? H : Math.min(H - 0.04, seatTop + { round: 0.14, rolled: 0.23 }[o.arms] || seatTop + 0.18)
  // the frame stays a little inside soft or overhanging arms
  const frameW = W - { round: 0.12, rolled: 0.09 }[o.arms] || W - 0.02
  const inner = W - armW * 2
  const seats = seatsFor(W, o.arms)
  const seatW = inner / seats
  const thick = 0.17 // of a seat cushion
  const baseTop = seatTop - thick
  const backDeep = o.back === 'cushions' ? 0.13 : 0.2

  addLegs(shifted, 'legs', o.legs, leg, corners(frameW, D, 0.075), 0.05)

  // the frame under the cushions and the back
  place('body', cushion(frameW, baseTop - leg, D - (o.arms === 'round' ? 0.09 : 0.03), { round: 0.022, top: 0, front: 0.004, side: 0.003, uneven: 0.002 }), [0, (baseTop + leg) / 2, 0])
  const backTop = o.back === 'cushions' ? H - 0.09 : H
  if (o.back === 'tufted') {
    const h = backTop - baseTop
    const { geometry, buttons } = tufted(o.arms === 'none' ? W : inner + 0.03, h, backDeep, { round: 0.06 })
    place('body', geometry, [0, baseTop + h / 2, -D / 2 + backDeep / 2 + 0.035], [-7, 0, 0])
    for (const [x, y, z] of buttons) place('body', disc(0.013, 0.009, 0.004, 14), [x, baseTop + h / 2 + y - 0.004, -D / 2 + backDeep / 2 + 0.035 + z - y * 0.12], [83, 0, 0])
  } else {
    const h = backTop - leg
    place('body', cushion(o.arms === 'none' ? W : inner + 0.02, h, backDeep, { round: 0.04, top: 0.01, front: 0.01, side: 0.004, uneven: 0.003 }), [0, leg + h / 2, -D / 2 + backDeep / 2 + 0.02], [-3, 0, 0])
  }

  for (const side of [-1, 1]) {
    if (o.arms !== 'none') addArm(shifted, o.arms, side, W, D, leg, armTop)
  }

  // seat and back cushions, one per seat, each a little different
  const backAt = -D / 2 + backDeep + 0.02
  const longSeat = o.chaise === 'left' ? 0 : o.chaise === 'right' ? seats - 1 : -1
  for (let i = 0; i < seats; i++) {
    const x = -inner / 2 + seatW * (i + 0.5)
    const isLong = i === longSeat
    const front = isLong ? depth - D / 2 - 0.01 : D / 2 + 0.004
    const deep = front - backAt
    const soft = { round: 0.05, top: 0.026, front: 0.016, side: 0.006, uneven: 0.006, seed: i * 3 + 1 }
    place('body', cushion(seatW - 0.006, thick, deep, soft), [x, baseTop + thick / 2, backAt + deep / 2])
    if (o.piping !== false) {
      for (const y of [baseTop + thick - 0.014, baseTop + 0.014]) place('body', piping(seatW - 0.014, deep - 0.01, 0.045), [x, y, backAt + deep / 2])
    }
    if (isLong) {
      const longer = depth - D
      place('body', cushion(seatW + armW, baseTop - leg, longer + 0.04, { round: 0.022, top: 0, front: 0.004, side: 0.003, uneven: 0.002 }), [x + (i ? armW : -armW) / 2, (baseTop + leg) / 2, D / 2 + longer / 2 - 0.03])
      const edge = x + (i ? 1 : -1) * (seatW / 2 + armW - 0.075)
      const other = x - (i ? 1 : -1) * (seatW / 2 - 0.075)
      addLegs(shifted, 'legs', o.legs, leg, [[edge, depth - D / 2 - 0.08], [other, depth - D / 2 - 0.08]], 0.05)
    }
    if (o.back === 'cushions') {
      const h = H - seatTop + 0.03
      place('body', cushion(seatW - 0.012, h, 0.17, { round: 0.065, top: 0.016, front: 0.045, side: 0.008, uneven: 0.009, seed: i * 5 + 2 }), [x, seatTop + h / 2 - 0.02, backAt + 0.075], [-11, 0, 0])
    }
  }

  // throw pillows lean in the corners, the second pair a bit further in
  const lean = backAt + (o.back === 'cushions' ? 0.24 : 0.13)
  for (let i = 0; i < (o.pillows || 0); i++) {
    const side = i % 2 ? 1 : -1
    const row = i >> 1
    const size = Math.min(0.44, H - seatTop + 0.05) - row * 0.05
    const x = side * (inner / 2 - size / 2 - 0.02 - row * 0.3)
    place('pillows', pillow(size, size, 0.2, i + 1), [x, seatTop + size / 2 - 0.02, lean + row * 0.08], [-24, side * -16, side * 6])
  }
}

// A tub chair: one padded wall bent around a round seat
export const buildTub = (kit, { width: W, depth: D, height: H, options: o }) => {
  const leg = 0.13
  const seatTop = 0.44
  const wall = 0.11
  const radius = W / 2 - wall / 2
  // the wall goes around the back half and a little further along the sides
  const around = Math.PI * radius * 1.28
  const h = H - leg
  const tub = cushion(around, h, wall, { round: 0.05, top: 0.008, front: 0.01, side: 0.01, uneven: 0.004 })
  // lower at both ends, so it slopes from the back down to the arms
  const { position } = tub.attributes
  for (let i = 0; i < position.count; i++) {
    const far = Math.abs(position.getX(i)) / (around / 2)
    const up = position.getY(i) + h / 2
    position.setY(i, up * (1 - 0.3 * far ** 2.2) - h / 2)
  }
  tub.deleteAttribute('normal')
  kit.add('body', bend(tub, radius), { at: [0, leg + h / 2, -D / 2 + wall / 2] })
  kit.add('body', disc(radius - 0.02, seatTop - leg - 0.12, 0.02), { at: [0, leg, -D / 2 + W / 2], size: [1, 1, (D / W) * 1.02] })
  // the seat is round at the back, where it meets the wall, and nearly
  // straight at the front
  const [seatW, seatD] = [W - wall * 2 + 0.03, D - wall - 0.01]
  const seat = cushion(seatW, 0.15, seatD, { round: 0.06, top: 0.03, front: 0.03, uneven: 0.005 })
  const net = seat.attributes.position
  for (let i = 0; i < net.count; i++) {
    const deep = net.getZ(i) / seatD + 0.5
    net.setX(i, net.getX(i) * (deep < 0.5 ? Math.sqrt(1 - (1 - deep * 2) ** 2 * 0.75) : 1))
  }
  seat.deleteAttribute('normal')
  kit.add('body', seat, { at: [0, seatTop - 0.07, wall / 2 - 0.005] })
  addLegs(kit, 'legs', o.legs, leg + 0.03, corners(W * 0.64, D * 0.68, 0.06), 0.042)
  // without legs the cover goes down to the floor
  if (o.legs === 'none') kit.add('body', disc(0.5, leg + 0.02, 0.02, 48), { size: [W - 0.03, 1, D - 0.03] })
  if (o.pillows) kit.add('pillows', pillow(0.42, 0.42, 0.16), { at: [0, seatTop + 0.2, -D / 2 + wall + 0.12], turn: [-14, 0, 0] })
}

// A wingback chair: a high back with a wing on each side
export const buildWingback = (kit, { width: W, depth: D, height: H, options: o }) => {
  const leg = 0.17
  const seatTop = 0.46
  const inner = W - 0.3
  addLegs(kit, 'legs', o.legs, leg + 0.01, corners(W - 0.06, D, 0.08), 0.045)
  if (o.legs === 'none') kit.add('body', cushion(W - 0.06, leg + 0.03, D - 0.05, { round: 0.02, top: 0, front: 0, uneven: 0.002 }), { at: [0, leg / 2 + 0.015, 0] })
  kit.add('body', cushion(W - 0.1, 0.15, D - 0.05, { round: 0.025, top: 0, front: 0.004, uneven: 0.002 }), { at: [0, leg + 0.075, 0] })

  const h = H - leg - 0.1
  const { geometry, buttons } =
    o.back === 'tufted' ? tufted(inner + 0.04, h, 0.16, { round: 0.06 }) : { geometry: cushion(inner + 0.04, h, 0.16, { round: 0.06, top: 0.02, front: 0.03 }), buttons: [] }
  const backAt = [0, leg + 0.1 + h / 2, -D / 2 + 0.17]
  kit.add('body', geometry, { at: backAt, turn: [-9, 0, 0] })
  for (const [x, y, z] of buttons) {
    if (y > seatTop - backAt[1] + 0.04) kit.add('body', disc(0.012, 0.009, 0.004, 14), { at: [x, backAt[1] + y - 0.004, backAt[2] + z - y * 0.158], turn: [81, 0, 0] })
  }

  for (const side of [-1, 1]) {
    // the arm, with a small roll on top
    kit.add('body', cushion(0.13, 0.36, D - 0.04, { round: 0.04, top: 0.01, front: 0.01, side: 0.006, uneven: 0.003 }), { at: [side * (W / 2 - 0.085), leg + 0.18, 0.005] })
    kit.add('body', disc(0.066, D - 0.08, 0.03, 26), { at: [side * (W / 2 - 0.07), leg + 0.38, -D / 2 + 0.08], turn: [90, 0, 0] })
    // the wing: a flat cushion, narrower towards its top and bottom
    const wingH = H - leg - 0.36
    const wing = cushion(0.075, wingH, 0.3, { round: 0.034, top: 0.01, front: 0.012, side: 0.008, uneven: 0.003 })
    const { position } = wing.attributes
    for (let i = 0; i < position.count; i++) {
      const up = position.getY(i) / wingH + 0.5
      const deep = 0.62 + 0.38 * Math.sin(Math.min(1, up * 0.95 + 0.12) * Math.PI) - up ** 6 * 0.18
      position.setZ(i, -0.15 + (position.getZ(i) + 0.15) * deep)
    }
    wing.deleteAttribute('normal')
    kit.add('body', wing, { at: [side * (inner / 2 + 0.045), leg + 0.36 + wingH / 2 - 0.01, -D / 2 + 0.23], turn: [-9, side * -13, 0] })
  }
  const deep = D - 0.2
  kit.add('body', cushion(inner + 0.05, 0.16, deep, { round: 0.05, top: 0.03, front: 0.016, uneven: 0.005 }), { at: [0, seatTop - 0.08, D / 2 - deep / 2 + 0.01] })
  kit.add('body', piping(inner + 0.036, deep - 0.012, 0.045), { at: [0, seatTop - 0.016, D / 2 - deep / 2 + 0.01] })
  if (o.pillows) kit.add('pillows', pillow(0.4, 0.4, 0.15), { at: [0, seatTop + 0.2, -D / 2 + 0.36], turn: [-16, 0, 0] })
}

// Poufs, footstools and benches: a padded block, round or square
export const buildPouf = (kit, { width: W, depth: D, height: H, options: o }) => {
  const leg = o.legs === 'none' ? 0 : Math.min(0.14, H * 0.35)
  const h = H - leg
  if (o.shape === 'round') {
    const soft = Math.min(h * 0.42, 0.09)
    kit.add('body', disc(W / 2, h, soft, 56), { at: [0, leg, 0], size: [1, 1, D / W] })
    // the cords are sewn on where the side turns into the top
    const edge = soft * 0.27
    for (const y of [leg + edge, H - edge]) kit.add('body', hoop(W - edge * 2, D - edge * 2), { at: [0, y, 0] })
  } else if (o.back === 'tufted') {
    const { geometry, buttons } = tufted(W, D, h, { round: 0.05 })
    kit.add('body', geometry, { at: [0, leg + h / 2, 0], turn: [-90, 0, 0] })
    for (const [x, y, z] of buttons) kit.add('body', disc(0.013, 0.009, 0.004, 14), { at: [x, leg + h / 2 + z - 0.004, -y] })
  } else {
    kit.add('body', cushion(W, h, D, { round: 0.045, top: 0.024, front: 0.01, side: 0.01, uneven: 0.004 }), { at: [0, leg + h / 2, 0] })
    kit.add('body', piping(W - 0.012, D - 0.012, 0.04), { at: [0, H - 0.014, 0] })
  }
  addLegs(kit, 'legs', o.legs, leg + 0.012, corners(W, D, Math.min(W, D) * (o.shape === 'round' ? 0.24 : 0.12)), 0.042)
  if (o.legs !== 'none') kit.add('legs', board(W * 0.5, 0.012, D * 0.5), { at: [0, leg + 0.004, 0] })
}

export default buildSofa
