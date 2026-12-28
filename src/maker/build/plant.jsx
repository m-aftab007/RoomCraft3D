// Potted plants and vases.
//
// A leaf is a flat sheet that is folded a little along its middle and bends
// down under its own weight. Turning each one another way, and making some
// younger than others, is enough to make a believable plant.

import * as THREE from 'three'
import { random } from '../../paint/noise.jsx'
import { roundProfile, tube, turned } from '../shapes.jsx'

// shape says how wide the leaf is at every place along its length, 0 to 1
const leaf = (long, wide, { droop = 0.5, fold = 0.25, shape = (t) => Math.sin(Math.PI * t ** 0.8) ** 0.8, notches = 0 } = {}) => {
  const rows = notches ? 26 : 10
  const flat = new THREE.PlaneGeometry(1, 1, 4, rows)
  const { position } = flat.attributes
  const shade = new Float32Array(position.count)
  for (let i = 0; i < position.count; i++) {
    const side = position.getX(i) * 2 // -1 to 1 across the leaf
    const t = position.getY(i) + 0.5 // 0 at the stem, 1 at the tip
    const cut = notches ? 1 - 0.5 * Math.max(0, Math.cos(t * notches * Math.PI * 2)) ** 3 * Math.abs(side) : 1
    const half = (wide / 2) * shape(t) * cut
    const bow = droop * t * t
    position.setXYZ(i, side * half, Math.sin(bow) * -long * 0.55 * t + Math.abs(side) * half * fold * 2, Math.cos(bow) * long * t)
    // lighter towards the tip, darker along the middle vein
    shade[i] = 0.78 + t * 0.2 + (Math.abs(side) > 0.1 ? 0.06 : -0.16)
  }
  flat.deleteAttribute('normal')
  flat.setAttribute('shade', new THREE.BufferAttribute(shade, 1))
  return flat
}

const addPot = (kit, style, r, h) => {
  const profiles = {
    round: [[0.62, 0], [0.7, 0.03], [0.9, 0.24], [1, 0.6], [0.95, 0.92], [0.96, 0.99], [0.92, 1], [0.87, 0.98], [0.85, 0.88]],
    straight: [[0.84, 0], [0.87, 0.02], [0.93, 0.5], [0.99, 0.96], [0.97, 1], [0.9, 1], [0.87, 0.97], [0.85, 0.88]],
  }
  kit.add('pot', turned([[0, 0], ...roundProfile(profiles[style], 30), [0, 0.88]].map(([x, y]) => [x * r, y * h]), 44))
  kit.add('soil', turned([[r * 0.84, 0], [r * 0.4, 0.012], [0, 0.016]].toReversed().map(([x, y]) => [x, 0.016 - y]).toReversed(), 30), { at: [0, h * 0.88, 0] })
}

const buildPlant = (kit, { width: W, depth: D, height: H, options: o }) => {
  const next = random(Math.round(H * 1000) + o.style.length)
  const small = Math.min(W, D)
  const potH = Math.min(0.34, H * (H > 0.8 ? 0.26 : 0.42))
  const potR = Math.min(small * 0.34, potH * 0.62)
  addPot(kit, o.pot || 'round', potR, potH)
  const top = potH * 0.88
  const free = H - top
  const reach = small / 2

  if (o.style === 'snake') {
    // stiff upright blades
    for (let i = 0; i < 17; i++) {
      const [angle, far] = [next() * 360, (i / 17) ** 0.6 * potR * 0.66]
      const long = free * (0.55 + next() * 0.45)
      const blade = leaf(long, small * 0.13 + next() * 0.012, { droop: 0.06 + next() * 0.1, fold: 0.32, shape: (t) => (0.6 + 0.4 * Math.sin(Math.PI * t)) * (1 - t ** 5) ** 0.7 })
      const lean = 3 + (far / potR) * 17
      kit.add('leaves', blade, { at: [Math.sin((angle * Math.PI) / 180) * far, top - 0.02, Math.cos((angle * Math.PI) / 180) * far], turn: [lean - 90, 0, 0], spin: angle })
    }
  } else if (o.style === 'monstera' || o.style === 'palm') {
    // every leaf has its own stalk, rising from the soil and bending outwards
    const palm = o.style === 'palm'
    const count = palm ? 16 : 13
    for (let i = 0; i < count; i++) {
      const angle = (i * 137.5 * Math.PI) / 180 // the golden angle, as real plants grow
      const young = i / count
      const height = top + free * (palm ? 0.3 + young * 0.38 : 0.28 + young * 0.52)
      const out = reach * (0.62 - young * 0.36)
      const end = [Math.sin(angle) * out, height, Math.cos(angle) * out]
      kit.add('stems', tube([[Math.sin(angle) * potR * 0.2, top - 0.02, Math.cos(angle) * potR * 0.2], [Math.sin(angle) * out * 0.42, top + (height - top) * 0.62, Math.cos(angle) * out * 0.42], end], [0.012, 0.007], { steps: 9 }))
      const long = palm ? reach * 1.25 : reach * (0.62 + next() * 0.24)
      if (palm) {
        // a feather: narrow leaflets along both sides of the stalk
        for (let k = 0; k < 9; k++) {
          for (const s of [-1, 1]) {
            const t = k / 9
            const from = [end[0] * (0.62 + t * 0.75), height - 0.05 + t * free * 0.2 - t * t * free * 0.24, end[2] * (0.62 + t * 0.75)]
            kit.add('leaves', leaf(long * (0.42 - t * 0.2), 0.026, { droop: 0.7, fold: 0.2 }), { at: from, turn: [-14, 0, 0], spin: (angle * 180) / Math.PI + s * (62 - t * 34) })
          }
        }
      } else {
        const blade = leaf(long, long * 0.88, { droop: 0.75, fold: 0.1, notches: 5, shape: (t) => Math.min(1, t * 6) ** 0.5 * (1 - t ** 3) ** 0.62 })
        kit.add('leaves', blade, { at: end, turn: [-16 + next() * 20, 0, next() * 20 - 10], spin: (angle * 180) / Math.PI })
      }
    }
  } else {
    // a fiddle-leaf fig: one or two trunks with big leaves all the way up
    const trunks = small > 0.55 ? 3 : 2
    for (let s = 0; s < trunks; s++) {
      const [lx, lz] = [(next() - 0.5) * reach * 0.8, (next() - 0.5) * reach * 0.8]
      const tall = free * (1 - s * 0.2) * 0.86
      const at = (t) => [lx * t * t, top + tall * t, lz * t * t]
      kit.add('stems', tube([at(0), at(0.35), at(0.7), at(1)], [0.022, 0.009], { steps: 14 }))
      const leaves = Math.round(tall / 0.062)
      for (let i = 0; i < leaves; i++) {
        const t = 0.24 + (0.76 * i) / leaves
        const long = Math.min(0.36, reach * 0.96) * (1 - t * 0.36) * (0.85 + next() * 0.3)
        kit.add('leaves', leaf(long, long * 0.6, { droop: 0.35 + next() * 0.35, fold: 0.16, shape: (u) => Math.sin(Math.PI * u ** 1.25) ** 0.62 }), {
          at: at(t), turn: [-40 + (1 - t) * 26 + next() * 14, 0, next() * 16 - 8], spin: i * 137.5 + s * 50,
        })
      }
    }
  }
}

// A vase with dry branches, for tables and shelves
export const buildVase = (kit, { width: W, height: H }) => {
  const next = random(5)
  const h = H * 0.46
  const r = Math.min(W * 0.36, h * 0.46)
  kit.add('pot', turned([[0, 0], ...roundProfile([[r * 0.55, 0], [r * 0.62, h * 0.02], [r * 0.95, h * 0.26], [r, h * 0.45], [r * 0.72, h * 0.74], [r * 0.34, h * 0.9], [r * 0.42, h], [r * 0.34, h], [r * 0.26, h * 0.9]], 34), [0, h * 0.88]], 40))
  for (let i = 0; i < 7; i++) {
    const angle = (i * 137.5 * Math.PI) / 180
    const out = (W / 2 - 0.02) * (0.45 + next() * 0.55)
    const tall = H * (0.78 + next() * 0.22)
    const end = [Math.sin(angle) * out, tall, Math.cos(angle) * out]
    kit.add('stems', tube([[0, h * 0.86, 0], [end[0] * 0.3, (h + tall) / 2, end[2] * 0.3], end], [0.005, 0.0025], { steps: 8 }))
    for (let k = 0; k < 7; k++) {
      const t = 0.45 + k * 0.09
      kit.add('leaves', leaf(0.045 + next() * 0.02, 0.02, { droop: 0.3 }), { at: [end[0] * t * t, h + (tall - h) * t, end[2] * t * t], turn: [-50, 0, 0], spin: next() * 360 })
    }
  }
}

export default buildPlant
