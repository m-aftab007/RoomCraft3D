// Beds: a frame, a headboard and bedding that looks slept in, not ironed.
// Also the charpai, the woven bed found in almost every home in Pakistan.

import * as THREE from 'three'
import addLegs, { corners } from './legs.jsx'
import { bar, board, channels, cushion, disc, fancyLeg, mould, piping, pillow, tufted } from '../shapes.jsx'
import { lumps } from '../../paint/noise.jsx'

// A duvet or blanket lying over the mattress: flat on top and falling down
// at the sides in soft folds. y is measured from the middle of the cloth.
const drape = (w, h, d, { folds = 0.012, seed = 1, puff = 0.02 } = {}) => {
  const cloth = board(w, h, d, 0.05, 0.05)
  return mould(cloth, [w, h, d], (p, a, b, c) => {
    const { x, y, z } = p
    const hang = Math.max(0, 0.5 - b / 2) // 0 on top, 1 at the hem
    // the folds get deeper towards the hem
    const fold = Math.sin(z * 19 + lumps(z * 3, seed, 0) * 3) * folds * hang * 2
    const foldFront = Math.sin(x * 17 + lumps(x * 3, seed, 9) * 3) * folds * hang * 2
    if (Math.abs(a) > 0.9) p.x += Math.sign(a) * (fold + hang * 0.012)
    if (c > 0.9) p.z += foldFront + hang * 0.012
    if (b > 0) {
      const soft = Math.max(0, 1 - a ** 6) * Math.max(0, 1 - c ** 6)
      p.y += soft * (puff + lumps(x * 5, seed, z * 5, seed) * 0.014 + lumps(x * 12, seed, z * 11, seed) * 0.005)
    } else p.y += lumps(x * 4, y, z * 4, seed) * 0.012
    return 1 - Math.max(0, -Math.sin(z * 19 + lumps(z * 3, seed, 0) * 3)) * 0.18 * hang * (Math.abs(a) > 0.9 ? 1 : 0)
  })
}

// Cuts a strip out of a cloth and lifts it a little: a throw lying over the
// duvet, or the end of the duvet folded back. Made from the same cloth, it
// follows every bump of it, and its edges sink back in, so no gap shows.
const layer = (cloth, from, to, lift) => {
  if (!cloth.attributes.normal) cloth.computeVertexNormals()
  const { position, normal, shade } = cloth.attributes
  const inside = (i) => position.getZ(i) >= from && position.getZ(i) <= to
  const strip = cloth.clone()
  const index = []
  for (let i = 0; i < cloth.index.count; i += 3) {
    const corner = [0, 1, 2].map((k) => cloth.index.getX(i + k))
    if (corner.every(inside)) index.push(...corner)
  }
  strip.setIndex(index)
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i)
    const edge = Math.min(1, Math.max(0, Math.min(z - from, to - z) - 0.004) / 0.03)
    const up = -0.004 + (lift + 0.004) * edge
    strip.attributes.position.setXYZ(i, position.getX(i) + normal.getX(i) * up, position.getY(i) + normal.getY(i) * up, z + normal.getZ(i) * up)
  }
  strip.setAttribute('shade', shade.clone())
  strip.deleteAttribute('normal')
  return strip
}

const addHeadboard = (kit, style, W, bottom, top, z) => {
  const h = top - bottom
  const middle = [0, bottom + h / 2, z]
  if (style === 'channels') kit.add('head', channels(W, h, 0.09, Math.round(W / 0.15)), { at: middle })
  else if (style === 'tufted') {
    const { geometry, buttons } = tufted(W, h, 0.1, { across: 0.19, down: 0.17 })
    kit.add('head', geometry, { at: middle })
    for (const [x, y, d] of buttons) kit.add('head', disc(0.014, 0.01, 0.004, 14), { at: [x, middle[1] + y, z + d - 0.004], turn: [90, 0, 0] })
  } else if (style === 'panel') {
    kit.add('head', cushion(W, h, 0.09, { round: 0.03, top: 0.004, front: 0.016, uneven: 0.002 }), { at: middle })
    kit.add('head', piping(W - 0.016, h - 0.016, 0.028), { at: [0, middle[1], z + 0.036], turn: [90, 0, 0] })
  } else if (style === 'cane') {
    kit.add('cane', board(W - 0.12, h * 0.62, 0.006, 0.002), { at: [0, top - h * 0.36, z] })
    for (const x of [-W / 2 + 0.03, 0, W / 2 - 0.03]) kit.add('frame', board(0.055, h, 0.04, 0.008), { at: [x, middle[1], z] })
    for (const y of [top - 0.03, top - h * 0.68]) kit.add('frame', board(W, 0.06, 0.042, 0.012), { at: [0, y, z] })
  } else if (style === 'slats') {
    for (const x of [-W / 2 + 0.03, W / 2 - 0.03]) kit.add('frame', board(0.06, h, 0.05, 0.008), { at: [x, middle[1], z] })
    for (let i = 0; i < 4; i++) kit.add('frame', board(W - 0.08, h * 0.13, 0.022, 0.006), { at: [0, top - 0.05 - h * 0.17 * i, z] })
  } else if (style === 'carved') {
    // a panelled wooden headboard with a raised middle, as in a wedding set
    kit.add('frame', board(W, h * 0.86, 0.035, 0.006), { at: [0, bottom + h * 0.43, z] })
    kit.add('frame', bar([[-W / 2 - 0.01, top - h * 0.14, z], [-W * 0.3, top - h * 0.12, z], [0, top - 0.02, z], [W * 0.3, top - h * 0.12, z], [W / 2 + 0.01, top - h * 0.14, z]], 0.07, 0.07, { side: [0, 1, 0] }))
    for (const x of [-1, 1]) kit.add('frame', fancyLeg(h + bottom - 0.06, 0.045), { at: [x * (W / 2 - 0.02), 0, z + 0.01] })
    const each = (W - 0.2) / 3
    for (let i = -1; i <= 1; i++) {
      kit.add('frame', board(each - 0.05, h * 0.5, 0.02, 0.009), { at: [i * each, bottom + h * 0.52, z + 0.022] })
      kit.add('frame', piping(each - 0.02, h * 0.56, 0.02, 0.018), { at: [i * each, bottom + h * 0.52, z + 0.02], turn: [90, 0, 0] })
    }
  } else if (style === 'wood') {
    kit.add('frame', board(W, h, 0.035, 0.008), { at: middle })
    for (let i = 1; i < 4; i++) kit.add('frame', board(W - 0.004, 0.004, 0.038, 0.001), { at: [0, bottom + (h * i) / 4, z] })
  }
}

const buildBed = (kit, { width: W, depth: D, height: H, options: o }) => {
  const leg = o.legs === 'none' ? 0.02 : 0.14
  const railTop = 0.32
  const matTop = 0.56
  const soft = ['panel', 'channels', 'tufted'].includes(o.head)
  const headZ = -D / 2 + 0.05
  const [front, start] = [D / 2 - 0.03, -D / 2 + 0.1]
  const long = front - start

  if (o.head !== 'none') addHeadboard(kit, o.head, W, soft ? leg : 0.1, H, headZ)
  // the box the mattress lies in
  if (soft) kit.add('head', cushion(W - 0.02, railTop - leg, long + 0.05, { round: 0.03, top: 0, front: 0.006, side: 0.006, uneven: 0.002 }), { at: [0, (railTop + leg) / 2, (front + start) / 2] })
  else {
    for (const x of [-1, 1]) kit.add('frame', board(0.032, 0.18, long + 0.06, 0.006), { at: [x * (W / 2 - 0.025), railTop - 0.09, (front + start) / 2] })
    kit.add('frame', board(W, 0.2, 0.035, 0.008), { at: [0, railTop - 0.09, front + 0.01] })
    kit.add('frame', board(W - 0.06, 0.02, long, 0.004), { at: [0, railTop - 0.09, (front + start) / 2] })
  }
  if (o.head === 'carved') for (const x of [-1, 1]) kit.add('frame', fancyLeg(railTop + 0.12, 0.045), { at: [x * (W / 2 - 0.02), 0, front] })
  else addLegs(kit, 'legs', o.legs, leg + 0.01, corners(W, D, 0.08, 9), 0.055)

  const mat = [W - 0.07, matTop - railTop + 0.03, long - 0.02]
  kit.add('sheet', cushion(...mat, { round: 0.05, top: 0.012, front: 0.004, side: 0.004, uneven: 0.004 }), { at: [0, (matTop + railTop) / 2 - 0.015, (front + start) / 2 + 0.005] })

  // the duvet covers the lower two thirds, its end folded back
  const coverLong = long * 0.68
  const coverH = 0.27
  const coverZ = front - coverLong / 2 + 0.025
  const coverAt = { at: [0, matTop + 0.045 - coverH / 2, coverZ] }
  const duvet = drape(W + 0.03, coverH, coverLong, { seed: 3 })
  kit.add('fold', layer(duvet, -coverLong / 2 - 0.05, -coverLong / 2 + 0.3, 0.016), coverAt)
  // a throw across the foot of the bed
  if (o.throw) kit.add('throw', layer(duvet, coverLong / 2 - 0.72, coverLong / 2 - 0.22, 0.012), coverAt)
  kit.add('cover', duvet, coverAt)

  // two rows of pillows for a double bed, one for a single
  const double = W > 1.25
  const each = double ? Math.min(0.72, W / 2 - 0.08) : Math.min(0.66, W - 0.2)
  for (const x of double ? [-W / 4, W / 4] : [0]) {
    kit.add('sheet', pillow(each, 0.45, 0.21, 2 + x), { at: [x, matTop + 0.17, start + 0.17], turn: [-52, 0, x * 3] })
    kit.add('fold', pillow(each * 0.94, 0.43, 0.2, 6 + x), { at: [x * 0.98, matTop + 0.17, start + 0.34], turn: [-46, 0, -x * 4] })
  }
  if (o.throw && double) kit.add('throw', pillow(0.44, 0.3, 0.15, 4), { at: [0.02, matTop + 0.17, start + 0.52], turn: [-38, 0, 2] })
}

// A bunk bed: two low beds above each other, with a ladder
export const buildBunk = (kit, { width: W, depth: D, height: H }) => {
  for (const x of [-1, 1]) for (const z of [-1, 1]) kit.add('frame', board(0.06, H, 0.06, 0.008), { at: [x * (W / 2 - 0.03), H / 2, z * (D / 2 - 0.03)] })
  for (const y of [0.34, H * 0.64]) {
    for (const x of [-1, 1]) kit.add('frame', board(0.026, 0.13, D - 0.1, 0.006), { at: [x * (W / 2 - 0.03), y, 0] })
    for (const z of [-1, 1]) kit.add('frame', board(W - 0.1, 0.13, 0.026, 0.006), { at: [0, y, z * (D / 2 - 0.03)] })
    kit.add('frame', board(W - 0.08, 0.018, D - 0.08), { at: [0, y - 0.02, 0] })
    kit.add('sheet', cushion(W - 0.1, 0.15, D - 0.11, { round: 0.04, top: 0.01 }), { at: [0, y + 0.07, 0] })
    kit.add('cover', drape(W - 0.08, 0.14, D * 0.66, { seed: y, folds: 0.005, puff: 0.014 }), { at: [0, y + 0.125, D * 0.14] })
    kit.add('fold', pillow(Math.min(0.6, W - 0.22), 0.38, 0.17, 3), { at: [0, y + 0.22, -D / 2 + 0.28], turn: [-72, 0, 0] })
  }
  const rail = H * 0.64 + 0.3
  for (const x of [-1, 1]) for (const y of [rail, rail - 0.12]) kit.add('frame', board(0.022, 0.07, D - 0.1, 0.006), { at: [x * (W / 2 - 0.03), y, 0] })
  for (const z of [-1, 1]) for (const y of [rail, rail - 0.12, 0.62]) kit.add('frame', board(W - 0.1, 0.07, 0.022, 0.006), { at: [0, y, z * (D / 2 - 0.03)] })
  const step = W / 2 + 0.012
  for (const z of [0, 0.36]) kit.add('frame', board(0.026, H * 0.64 + 0.28, 0.05, 0.006), { at: [step, (H * 0.64 + 0.28) / 2, D * 0.18 + z] })
  for (let i = 1; i < 6; i++) kit.add('frame', board(0.05, 0.026, 0.34, 0.006), { at: [step, i * 0.24, D * 0.18 + 0.18] })
}

// A charpai: turned legs, round poles and woven strips across them
export const buildCharpai = (kit, { width: W, depth: D, height: H }) => {
  const pole = H - 0.09
  const [x, z] = [W / 2 - 0.05, D / 2 - 0.05]
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.add('frame', fancyLeg(H, 0.047), { at: [sx * x, 0, sz * z] })
  for (const s of [-1, 1]) {
    kit.add('frame', bar([[s * x, pole, -z], [s * x, pole, z]], 0.055, 0.055, { round: true }))
    kit.add('frame', bar([[-x, pole, s * z], [x, pole, s * z]], 0.055, 0.055, { round: true }))
  }
  // The bed is woven from flat cotton tape. Only the piece that lies on top
  // can be seen at every crossing, so each crossing gets one small patch that
  // arches up in the middle and dives under its neighbours at both ends.
  const tape = 0.046
  const [wide, long] = [x * 2 - 0.05, z * 2 - 0.05]
  const [nx, nz] = [Math.round(wide / tape), Math.round(long / tape)]
  const [sx, sz] = [wide / nx, long / nz]
  // it hangs a little lower in the middle
  const sag = (a, b) => 0.035 * Math.max(0, 1 - (a / x) ** 2) * Math.max(0, 1 - (b / z) ** 2)
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < nz; j++) {
      const lengthwise = (i + j) % 2 === 0
      const colored = lengthwise ? i % 7 === 3 : j % 6 === 2
      const [cx, cz] = [-wide / 2 + sx * (i + 0.5), -long / 2 + sz * (j + 0.5)]
      const patch = new THREE.PlaneGeometry(1, 1, 1, 4)
      const { position } = patch.attributes
      for (let k = 0; k < position.count; k++) {
        const [across, along] = [position.getX(k) * 0.94, position.getY(k) * 1.24]
        const px = cx + (lengthwise ? across : along) * sx
        const pz = cz + (lengthwise ? -along : across) * sz
        position.setXYZ(k, px, pole + 0.024 - sag(px, pz) + Math.cos(along * Math.PI) * 0.005, pz)
      }
      patch.deleteAttribute('normal')
      kit.add(colored ? 'throw' : 'sheet', patch)
    }
  }
  const under = board(wide, 0.004, long, 0.001, 0.12)
  const { position } = under.attributes
  for (let k = 0; k < position.count; k++) position.setY(k, position.getY(k) - sag(position.getX(k), position.getZ(k)))
  under.deleteAttribute('normal')
  kit.add('sheet', under, { at: [0, pole + 0.015, 0] })
}

export default buildBed
