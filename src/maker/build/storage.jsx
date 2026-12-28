// Everything that is a box with something in front: wardrobes, sideboards,
// chests of drawers, bookshelves, TV units, bedside tables, show cases.
//
// The box is divided into columns, and each column into cells from the
// bottom up. A cell is a door, a drawer or an open shelf, and one function
// makes the front of all of them, so every style of door works everywhere.

import addLegs, { corners } from './legs.jsx'
import { bar, board, softProfile, tube, turned } from '../shapes.jsx'
import { random } from '../../paint/noise.jsx'

const BOARD = 0.02 // thickness of the boards
const GAP = 0.003 // the line between two doors

const addHandle = (kit, style, { x, y, z, w, h, drawer, hinge }) => {
  if (style === 'none') return
  // on a door the handle sits at the side that opens, away from the hinge
  const hx = drawer ? x : x + (hinge === 'left' ? 1 : -1) * (w / 2 - 0.045)
  const long = drawer ? Math.min(0.16, w * 0.4) : Math.min(0.2, h * 0.3)
  const hy = drawer ? y : h > 1.1 ? y - h / 2 + Math.min(1.02, h * 0.52) : y
  if (style === 'knob') {
    kit.add('handles', turned(softProfile([[0, 0], [0.007, 0], [0.006, 0.014], [0.015, 0.02], [0.013, 0.03], [0, 0.032]], 0.003), 20), { at: [hx, hy, z], turn: [90, 0, 0] })
  } else if (style === 'long') {
    // a rail along the whole edge of the door
    if (drawer) kit.add('handles', board(w, 0.014, 0.02, 0.003), { at: [x, y + h / 2 - 0.007, z + 0.004] })
    else kit.add('handles', board(0.012, h, 0.02, 0.003), { at: [x + (hinge === 'left' ? 1 : -1) * (w / 2 - 0.006), y, z + 0.004] })
  } else if (style === 'cup') {
    kit.add('handles', bar([[hx - 0.045, hy, z], [hx - 0.034, hy, z + 0.02], [hx + 0.034, hy, z + 0.02], [hx + 0.045, hy, z]], 0.028, 0.006, { side: [0, 1, 0] }))
  } else {
    const ends = drawer ? [[hx - long / 2, hy], [hx + long / 2, hy]] : [[hx, hy - long / 2], [hx, hy + long / 2]]
    kit.add('handles', tube(ends.map(([a, b]) => [a, b, z + 0.026]), 0.0095, { steps: 2 }))
    for (const [a, b] of ends) {
      const [px, py] = drawer ? [a + Math.sign(hx - a) * 0.018, b] : [a, b + Math.sign(hy - b) * 0.018]
      kit.add('handles', tube([[px, py, z], [px, py, z + 0.026]], 0.0075, { steps: 2 }))
    }
  }
}

// One door or drawer front. z is where the box ends and the front begins.
export const addFront = (kit, { x, y, z, w, h, style = 'flat', handle = 'bar', drawer = false, hinge = 'left', part = 'fronts' }) => {
  const thick = 0.019
  const middle = z + thick / 2
  const rail = Math.min(0.065, w * 0.2, h * 0.28) // width of the frame of a framed door
  const framed = ['shaker', 'cane', 'glass', 'mirror', 'louvre'].includes(drawer && style !== 'shaker' ? 'flat' : style)

  if (framed) {
    for (const s of [-1, 1]) {
      kit.add(part, board(rail, h, thick, 0.002), { at: [x + s * (w / 2 - rail / 2), y, middle] })
      kit.add(part, board(w - rail * 2, rail, thick, 0.002), { at: [x, y + s * (h / 2 - rail / 2), middle] })
    }
    const [iw, ih] = [w - rail * 2 + 0.004, h - rail * 2 + 0.004]
    if (style === 'louvre') {
      const count = Math.max(2, Math.round(ih / 0.042))
      for (let i = 0; i < count; i++) kit.add(part, board(iw, 0.046, 0.007, 0.002), { at: [x, y - ih / 2 + (ih * (i + 0.5)) / count, middle - 0.001], turn: [-32, 0, 0] })
      kit.add(part, board(iw, ih, 0.003, 0.001), { at: [x, y, z + 0.002] })
    } else {
      const inside = { shaker: part, cane: 'cane', glass: 'glass', mirror: 'mirror' }[style]
      kit.add(inside, board(iw, ih, style === 'shaker' ? 0.01 : 0.005, 0.001), { at: [x, y, z + (style === 'shaker' ? 0.006 : 0.008)] })
      if (style === 'cane') kit.add('body', board(iw, ih, 0.003, 0.001), { at: [x, y, z - 0.03] })
    }
  } else {
    kit.add(part, board(w, h, thick, 0.0025), { at: [x, y, middle] })
    if (style === 'fluted') {
      const count = Math.max(3, Math.round(w / 0.03))
      for (let i = 0; i < count; i++) {
        const at = x - w / 2 + (w * (i + 0.5)) / count
        kit.add(part, bar([[at, y - h / 2 + 0.002, z + thick], [at, y + h / 2 - 0.002, z + thick]], (w / count) * 0.92, 0.018, { round: true }))
      }
    }
  }
  addHandle(kit, handle, { x, y, z: z + thick + (style === 'fluted' ? 0.007 : 0), w, h, drawer, hinge })
}

// Books and a few objects, so that open shelves do not stand empty
const fillShelf = (kit, x, y, w, h, d, next) => {
  const kind = next()
  const names = ['bookA', 'bookB', 'bookC', 'bookD']
  if (kind < 0.62) {
    let at = x - w / 2 + 0.015
    const end = at + w * (0.45 + next() * 0.45)
    while (at < end - 0.045) {
      const [bw, bh, bd] = [0.018 + next() * 0.026, h * (0.55 + next() * 0.3), Math.min(d * 0.8, 0.15 + next() * 0.05)]
      kit.add(names[Math.floor(next() * 4)], board(bw, bh, bd, 0.003), { at: [at + bw / 2, y + bh / 2, d * 0.08 - bd / 2 + d * 0.22] })
      at += bw + 0.0015
    }
  } else if (kind < 0.82) {
    // a small lying pile with a bowl on top
    let top = y
    for (let i = 0; i < 3; i++) {
      const bh = 0.022 + next() * 0.014
      kit.add(names[Math.floor(next() * 4)], board(0.2 - i * 0.02, bh, 0.14, 0.003), { at: [x, top + bh / 2, 0.02], turn: [0, next() * 16 - 8, 0] })
      top += bh
    }
    kit.add('vase', turned([[0, 0], [0.03, 0], [0.055, 0.03], [0.05, 0.032], [0.026, 0.006], [0, 0.006]], 24), { at: [x, top, 0.02] })
  } else {
    const s = Math.min(1, h / 0.32)
    kit.add('vase', turned(softProfile([[0, 0], [0.035, 0], [0.062, 0.07], [0.05, 0.13], [0.022, 0.17], [0.03, 0.2], [0.024, 0.2], [0.016, 0.17], [0, 0.16]], 0.02), 28), { at: [x + w * 0.1, y, 0.02], size: s })
  }
}

// Doors open in pairs, with their handles side by side. One that is left over
// has its hinge at the outside: at the left end on the left, else on the right.
const hingeOf = (columns, i) => {
  const isDoor = (column) => column?.cells.some(({ kind }) => kind === 'door')
  let first = i
  while (isDoor(columns[first - 1])) first--
  const second = (i - first) % 2 === 1
  const alone = !second && !isDoor(columns[i + 1])
  return second || (alone && i > 0) ? 'right' : 'left'
}

// columns: [{ w: share of the width, cells: [{ h: share of the height, kind: 'door' | 'drawer' | 'open' }] }]
const addBox = (kit, { W, D, bottom, top, columns, o }) => {
  const h = top - bottom
  const front = D / 2 - 0.019 // the fronts stay inside the footprint
  const deep = front + D / 2
  const z = -D / 2 + deep / 2
  const middle = bottom + h / 2
  for (const s of [-1, 1]) kit.add('body', board(BOARD, h, deep, 0.002), { at: [s * (W / 2 - BOARD / 2), middle, z] })
  kit.add('body', board(W - BOARD * 2, BOARD, deep, 0.002), { at: [0, bottom + BOARD / 2, z] })
  kit.add('body', board(W, BOARD, deep, 0.002), { at: [0, top - BOARD / 2, z] })
  kit.add('body', board(W - BOARD, h - BOARD, 0.008, 0.001, 0.2), { at: [0, middle, -D / 2 + 0.006] })

  const total = columns.reduce((sum, column) => sum + column.w, 0)
  const next = random(Math.round(W * 100 + h * 10))
  let left = -W / 2
  columns.forEach((column, i) => {
    const w = (column.w / total) * W
    const x = left + w / 2
    if (i > 0) kit.add('body', board(BOARD * 0.9, h - BOARD * 2, deep - 0.01, 0.002), { at: [left, middle, z - 0.005] })
    const parts = column.cells.reduce((sum, cell) => sum + cell.h, 0)
    let y = bottom
    column.cells.forEach((cell, c) => {
      const ch = (cell.h / parts) * h
      const cy = y + ch / 2
      if (c > 0) kit.add('body', board(w - 0.01, BOARD * 0.9, deep - (cell.kind === 'open' ? 0.004 : 0.012), 0.002), { at: [x, y, z - 0.004] })
      if (cell.kind === 'open') {
        if (o.filled) fillShelf(kit, x, y + BOARD / 2, w - BOARD * 2, ch - BOARD, deep, next)
      } else {
        // behind glass the shelves can be seen
        if (o.front === 'glass' && cell.kind === 'door') {
          const count = Math.max(1, Math.round(ch / 0.36))
          for (let k = 0; k < count; k++) {
            const sy = y + (ch * k) / count
            if (k > 0) kit.add('body', board(w - BOARD, 0.014, deep - 0.03, 0.002), { at: [x, sy, z - 0.01] })
            fillShelf(kit, x, sy + 0.012, w - 0.06, ch / count - 0.03, deep, next)
          }
        }
        const size = { w: w - GAP, h: ch - GAP }
        const same = { x, y: cy, z: front, ...size, handle: o.handles }
        if (cell.kind === 'drawer') addFront(kit, { ...same, style: o.front === 'shaker' || o.front === 'fluted' ? o.front : 'flat', drawer: true })
        else addFront(kit, { ...same, style: cell.style || o.front, hinge: hingeOf(columns, i) })
      }
      y += ch
    })
    left += w
  })
}

// How each kind of storage divides itself into cells
const cells = (kind, share, count) => Array.from({ length: count }, () => ({ h: share, kind }))
const layouts = {
  // tall doors, drawers below if asked for, and small loft doors on top when
  // it reaches to the ceiling
  wardrobe: ({ height, options: o }) =>
    Array.from({ length: o.doors }, (_, i) => ({
      w: 1,
      cells: [
        ...cells('drawer', 0.2, o.drawers),
        { h: height > 2.3 ? 1.75 : 1.9, kind: 'door', style: o.mirror && i === Math.floor(o.doors / 2) ? 'mirror' : undefined },
        ...(height > 2.3 ? [{ h: 0.45, kind: 'door' }] : []),
      ],
    })),
  cabinet: ({ options: o }) => {
    const doors = Array.from({ length: o.doors }, () => ({ w: 1, cells: [{ h: 1, kind: 'door' }] }))
    if (o.drawers) doors.splice(Math.ceil(o.doors / 2), 0, { w: 1.1, cells: cells('drawer', 1, o.drawers) })
    return doors
  },
  drawers: ({ width, options: o }) => Array.from({ length: width > 1.15 ? 2 : 1 }, () => ({ w: 1, cells: cells('drawer', 1, o.drawers) })),
  shelf: ({ width, options: o }) =>
    Array.from({ length: Math.max(1, Math.round(width / 0.62)) }, () => ({ w: 1, cells: [...(o.doors ? [{ h: 1.3, kind: 'door' }] : []), ...cells('open', 1, o.shelves)] })),
  tv: ({ width, options: o }) => [
    { w: 1, cells: [{ h: 1, kind: 'door' }] },
    { w: width > 1.5 ? 1.5 : 1.1, cells: o.shelves ? cells('open', 1, Math.min(2, o.shelves)) : cells('drawer', 1, 2) },
    { w: 1, cells: [{ h: 1, kind: 'door' }] },
  ],
  bedside: ({ options: o }) => [{ w: 1, cells: [...cells('open', 1, o.shelves), ...cells('drawer', 0.8, o.drawers)] }],
}

const buildStorage = (kit, recipe) => {
  const { width: W, depth: D, height: H, options: o } = recipe
  const onLegs = !['plinth', 'none'].includes(o.legs)
  const bottom = o.legs === 'none' ? 0 : onLegs ? Math.min(0.15, H * 0.24) : Math.min(0.07, H * 0.14)
  const hasTop = o.top !== false && H < 1.3
  const top = hasTop ? H - 0.022 : H
  addBox(kit, { W: hasTop ? W - 0.012 : W, D: hasTop ? D - 0.008 : D, bottom, top, columns: layouts[o.layout](recipe), o })
  if (hasTop) kit.add('body', board(W, 0.022, D, 0.004), { at: [0, H - 0.011, 0] })
  // a cornice on a classic wardrobe
  if (o.cornice) {
    kit.add('body', board(W + 0.05, 0.03, D + 0.03, 0.008), { at: [0, H + 0.012, 0.008] })
    kit.add('body', board(W + 0.024, 0.03, D + 0.014, 0.012), { at: [0, H - 0.012, 0.004] })
  }
  if (onLegs) addLegs(kit, 'legs', o.legs, bottom + 0.004, corners(W, D, 0.06), 0.042)
  else if (bottom) kit.add('body', board(W - 0.03, bottom + 0.004, D - 0.07, 0.002), { at: [0, bottom / 2, -0.02] })
}

// An open steel or wooden rack
export const buildRack = (kit, { width: W, depth: D, height: H, options: o }) => {
  const post = 0.028
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.add('legs', board(post, H, post, 0.002), { at: [sx * (W / 2 - post / 2), H / 2, sz * (D / 2 - post / 2)] })
  const next = random(12)
  for (let i = 0; i <= o.shelves; i++) {
    const y = 0.12 + ((H - 0.16) * i) / o.shelves
    kit.add('body', board(W - 0.006, 0.022, D - 0.006, 0.003), { at: [0, y, 0] })
    if (o.filled && i < o.shelves) for (const s of W > 0.8 ? [-1, 1] : [0]) fillShelf(kit, (s * W) / 4, y + 0.012, W > 0.8 ? W / 2 - 0.08 : W - 0.1, (H - 0.16) / o.shelves - 0.04, D, next)
  }
}

export default buildStorage
