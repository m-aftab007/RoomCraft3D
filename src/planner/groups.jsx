// Furniture that belongs together is placed together. A designer does not
// look for a place for a coffee table, but for a place to sit: a sofa, the
// table in front of it, the television opposite. So the list of furniture is
// first sorted into groups, and each group knows the ways it can stand.
//
// A group is described from its own point of view. Its middle stands at the
// wall, x runs along the wall to the right and y into the room:
//
//   parts   the pieces: { item, x, y, turn }
//   zones   strips of floor people need: { x, y, w, d, weight, why }.
//           weight says how bad it is when something stands there.
//
// The distances are the usual ones of interior design: 0.9 m (3 feet) to open
// a wardrobe, 0.8 m (2 feet 6 inches) to walk beside a bed, 0.42 m (17 inches)
// from sofa to coffee table.

import { importance, optionsOf, seats } from './kinds.jsx'

const SOFA_TO_TABLE = 0.42
const GAP = 0.03 // so that pieces beside each other do not touch

const at = (item, x, y, turn = 0) => ({ item, x, y, turn })
const zone = (x, y, w, d, weight, why) => ({ x, y, w, d, weight, why })
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))

// Some model files are deeper than wide (a coffee table, a rack). These are
// turned a quarter, so their long side runs along the wall or the sofa.
const lying = (item) => (item.depth > item.width * 1.3 ? { w: item.depth, d: item.width, turn: 90 } : { w: item.width, d: item.depth, turn: 0 })

// ---------- sleeping ----------

const bedGroup = (bed, bedsides, rug, bench) => {
  const { width: w, depth: d } = bed
  const double = w > 1.25
  const make = (left, right, openLeft, openRight, cost, without = []) => {
    const parts = [at(bed, 0, d / 2)]
    const foot = d + (bench ? bench.depth + 0.06 : 0)
    const zones = [zone(0, foot + 0.4, w, 0.76, 2.5, 'the foot of the bed')]
    for (const [side, small, open] of [[-1, left, openLeft], [1, right, openRight]]) {
      if (small) parts.push(at(small, side * (w / 2 + small.width / 2 + GAP), small.depth / 2))
      const from = small ? small.depth : 0.1
      if (open) zones.push(zone(side * (w / 2 + 0.4), (from + d) / 2, 0.8, d - from, double ? 3 : 4, 'one side of the bed'))
    }
    if (bench) parts.push(at(bench, 0, d + bench.depth / 2 + 0.05))
    if (rug) {
      // two thirds under the bed, the rest where the feet land in the morning
      const size = rug.flexible ? { width: clamp(w + 1.2, 1.6, 3.2), depth: clamp(d * 0.8, 1.4, 2) } : {}
      const own = { ...rug, ...size }
      parts.push(at(own, 0, d + 0.45 - own.depth / 2))
    }
    return { parts, zones, cost, without }
  }
  const [one, two] = bedsides
  const shapes = []
  if (two) shapes.push(make(one, two, true, true, 0), make(one, null, true, false, 5, [two]), make(null, one, false, true, 5, [two]))
  else if (one) {
    shapes.push(make(one, null, true, !double ? false : true, 0), make(null, one, !double ? false : true, true, 0))
    if (double) shapes.push(make(one, null, true, false, 2.4), make(null, one, false, true, 2.4))
  } else {
    if (double) shapes.push(make(null, null, true, true, 0))
    shapes.push(make(null, null, true, false, double ? 2.4 : 0), make(null, null, false, true, double ? 2.4 : 0))
  }
  return { name: 'bed', main: bed, where: 'wall', shapes: () => shapes }
}

// Two single beds with a bedside table between them
const twinGroup = (beds, bedsides, rug) => {
  const [a, b] = beds
  const between = bedsides[0]
  const gap = Math.max(between ? between.width + GAP * 2 : 0, 0.6)
  const [ax, bx] = [-(gap + a.width) / 2, (gap + b.width) / 2]
  const parts = [at(a, ax, a.depth / 2), at(b, bx, b.depth / 2)]
  if (between) parts.push(at(between, 0, between.depth / 2))
  if (rug) parts.push(at({ ...rug, ...(rug.flexible ? { width: gap + 1.6, depth: 1.5 } : {}) }, 0, a.depth * 0.75))
  const zones = [zone(0, 1.3, gap, 1.4, 4, 'between the beds'), zone(0, a.depth + 0.4, a.width + b.width + gap, 0.76, 2.5, 'the foot of the beds')]
  return { name: 'bed', main: a, where: 'wall', shapes: () => [{ parts, zones, cost: 0, without: bedsides.slice(1) }] }
}

// ---------- sitting ----------

const sofaShape = (sofa) => {
  const { chaise } = optionsOf(sofa)
  const isL = ['left', 'right'].includes(chaise) && sofa.depth > 1.1
  return {
    seat: isL ? 0.95 : sofa.depth, // how deep the sofa itself is, without its chaise
    open: isL ? (chaise === 'right' ? 'left' : 'right') : null, // armchairs only fit on this side
    // the middle of the space in front of the seat, to the side of the chaise
    middle: isL ? (chaise === 'left' ? 1 : -1) * Math.min(1, Math.max(0.75, sofa.width * 0.32)) * 0.5 : 0,
  }
}

const sittingGroup = ({ sofa, second, unit, tv, coffee, rug, chairs, sides, lamp, pouf }) => {
  const screen = unit || tv
  const table = coffee && lying(coffee)
  const { seat, middle, open } = sofaShape(sofa)
  const wide = sofa.width

  // Everything around the sofa, seen from the sofa: its back is at y = 0 and
  // it looks down the y axis. The television group turns this around.
  // arms: where the armchairs go. room: how far it is from the seat to what
  // is opposite.
  const around = (arms, room) => {
    const [parts, without] = [[at(sofa, 0, sofa.depth / 2)], []]
    const tableD = table ? table.d : 0.5
    const tableW = table ? table.w : 0.8
    const centre = seat + SOFA_TO_TABLE + tableD / 2
    if (coffee) parts.push(at(coffee, middle, centre, table.turn))

    if (rug) {
      const size = rug.flexible ? { width: clamp(wide + 0.3, 1.7, 3.3), depth: clamp(Math.min(tableD + 1.25, (room + SOFA_TO_TABLE) * 0.92), 1.2, 2.4) } : {}
      const own = { ...rug, ...size }
      parts.push(at(own, 0, Math.max(centre, seat + own.depth / 2 - 0.3)))
    }

    const small = [...sides]
    const right = small.shift()
    const left = small.shift()
    if (right) parts.push(at(right, wide / 2 + right.width / 2 + GAP, right.depth / 2 + 0.06))
    if (left) parts.push(at(left, -(wide / 2 + left.width / 2 + GAP), left.depth / 2 + 0.06))
    if (lamp) parts.push(at(lamp, -(wide / 2 + (left ? left.width + GAP : 0) + lamp.width / 2 + 0.05), lamp.depth / 2 + 0.05))

    // An armchair at the side of the table, turned a little to the front.
    // A second sofa stands square to the first one.
    const beside = (chair, side, straight) => {
      const x = straight ? Math.max(tableW / 2 + SOFA_TO_TABLE, wide / 2 + GAP) + chair.depth / 2 : tableW / 2 + SOFA_TO_TABLE + chair.depth / 2 + 0.08
      const y = straight ? seat + 0.05 + chair.width / 2 : Math.max(centre + 0.08, seat + chair.width / 2 + 0.2)
      parts.push(at(chair, side * x + (straight ? 0 : middle), y, side < 0 ? (straight ? 270 : 292) : straight ? 90 : 68))
    }
    if (second) beside(second, arms.startsWith('left') ? 1 : -1, true)
    const [first, other, ...more] = chairs
    if (arms === 'opposite') {
      const y = centre + tableD / 2 + SOFA_TO_TABLE
      if (other) parts.push(at(first, -(first.width / 2 + 0.12), y + first.depth / 2, 180), at(other, other.width / 2 + 0.12, y + other.depth / 2, 180))
      else if (first) parts.push(at(first, 0, y + first.depth / 2, 180))
    } else if (arms.endsWith('none')) without.push(...[first, other].filter(Boolean))
    else {
      if (first) beside(first, arms === 'right' ? 1 : -1)
      if (other && arms === 'both') beside(other, 1)
      else if (other) without.push(other)
    }
    without.push(...more)
    if (pouf) {
      const y = centre + tableD / 2 + 0.3 + pouf.depth / 2
      if (arms !== 'opposite' && y + pouf.depth / 2 < seat + room - 0.6) parts.push(at(pouf, middle + 0.3, y))
      else without.push(pouf)
    }
    return { parts, without, centre }
  }

  let armWays = chairs.length > 1 ? [...(second ? [] : ['both']), 'left', 'right', 'none'] : chairs.length ? ['left', 'right', 'none'] : second ? ['left', 'right'] : ['none']
  if (open && second) armWays = [open === 'left' ? 'right none' : 'left none']
  else if (open && chairs.length) armWays = [open, 'none']
  const missing = (without) => without.reduce((sum, item) => sum + 2 + importance[item.type] * 0.05, 0)

  if (!screen) {
    const shapes = []
    for (const arms of chairs.length ? ['opposite', ...armWays] : armWays) {
      const { parts, without, centre } = around(arms, 1.6)
      const zones = [zone(middle, centre + (table ? table.d / 2 : 0.2) + 0.4, 1.4, 0.6, arms === 'opposite' ? 0 : 1.6, 'in front of the sofa')]
      shapes.push({ parts, zones, cost: missing(without) + (arms === 'left' || arms === 'right' ? 0.3 : 0), without })
    }
    return { name: 'sofa', main: sofa, where: 'wall', shapes: () => shapes }
  }

  // The television stands at the wall and the sofa looks at it: either from
  // the opposite wall, or from the middle of the room with space behind it.
  const unitD = unit ? unit.depth : 0.12
  const unitW = unit ? unit.width : tv.width
  const best = (tv?.width || 1.24) * 1.9 // the eyes are about two screen widths away
  const shapes = (depths) => {
    const out = []
    for (const depth of depths) {
      const most = depth - unitD - sofa.depth - GAP
      for (const space of [most, ...[1.9, 2.2, 2.6, 3, 3.5].filter((s) => most - s >= 0.8)]) {
        if (space < 1.35 || space > 5) continue
        const floating = space !== most
        for (const arms of armWays) {
          const { parts, without, centre } = around(arms, space + sofa.depth - seat)
          const back = unitD + space + sofa.depth // where the back of the sofa is, seen from the tv
          const turned = parts.map((part) => ({ ...part, x: -part.x, y: back - part.y, turn: part.turn + 180 }))
          if (unit) turned.push(at(unit, 0, unitD / 2))
          if (tv) turned.push({ ...at(tv, 0, unit ? unitD / 2 : tv.depth / 2 + 0.01), ...(unit && optionsOf(tv).standing !== 'no' ? { lift: unit.height } : {}) })
          const zones = [zone(0, unitD + 0.36, unitW, 0.62, 2.2, 'in front of the television')]
          const nearest = back - centre - (table ? table.d / 2 : 0.2) // the edge of the coffee table
          if (nearest > unitD + 1) zones.push(zone(0, (unitD + 0.67 + nearest) / 2, Math.min(1.5, wide), nearest - unitD - 0.67, 3.2, 'between the sofa and the television'))
          if (floating) zones.push(zone(0, back + 0.42, wide, 0.78, 2.6, 'behind the sofa'))
          const eyes = space + unitD / 2 + sofa.depth - seat + 0.4
          const view = 2.2 * Math.max(0, best - 0.25 - eyes) + 1.1 * Math.max(0, eyes - best - 1)
          const tight = table && back - centre - table.d / 2 < unitD + 0.55 ? 1.5 : 0
          out.push({ parts: turned, zones, cost: view + tight + missing(without) + (floating ? 0.4 + Math.max(0, 4.4 - depth) : 0) + (arms === 'left' || arms === 'right' ? 0.2 : 0), without, view: eyes })
        }
      }
    }
    return out
  }
  return { name: 'sofa', main: sofa, where: 'wall', screen: true, shapes }
}

// A television without a sofa: something to watch from the bed
const screenGroup = (unit, tv) => {
  const main = unit || tv
  const [w, d] = [main.width, unit ? unit.depth : 0.12]
  const parts = unit ? [at(unit, 0, d / 2)] : []
  if (tv) parts.push({ ...at(tv, 0, unit ? d / 2 : tv.depth / 2 + 0.01), ...(unit && optionsOf(tv).standing !== 'no' ? { lift: unit.height } : {}) })
  return { name: 'tv', main, where: 'wall', shapes: () => [{ parts, zones: unit ? [zone(0, d + 0.36, w, 0.7, 2, 'in front of the television')] : [], cost: 0, without: [] }] }
}

// ---------- eating and working ----------

// Where the chairs go around a table: [x, y, turn] for each
const chairsAround = (table, chairs) => {
  const { w, d } = lying(table)
  const [cw, cd] = [Math.max(...chairs.map((chair) => chair.width)), Math.max(...chairs.map((chair) => chair.depth))]
  const { shape } = optionsOf(table)
  const round = shape === 'round' || (table.model && Math.abs(w - d) < 0.05)
  const n = chairs.length
  if (round) {
    return chairs.map((_, i) => {
      const a = (i / n) * Math.PI * 2 + (n === 2 ? Math.PI / 2 : 0)
      const far = w / 2 + cd / 2 + 0.04
      return [Math.sin(a) * far, Math.cos(a) * far, (180 - (a * 180) / Math.PI + 360) % 360]
    })
  }
  // the long sides first, whoever is left sits at the ends
  const perSide = Math.max(1, Math.floor((w - 0.06) / (cw + 0.08)))
  const long = Math.min(n, perSide * 2)
  const [front, back] = [Math.ceil(long / 2), Math.floor(long / 2)]
  const row = (count, y, turn) => Array.from({ length: count }, (_, i) => [((i + 0.5) / count - 0.5) * w * (count === 1 ? 0 : 0.96), y, turn])
  const far = d / 2 + cd / 2 + 0.02
  const places = [...row(front, far, 180), ...row(back, -far, 0)]
  const end = w / 2 + cd / 2 + 0.02
  if (n - long > 0) places.push([end, 0, 90])
  if (n - long > 1) places.push([-end, 0, 270])
  return places
}

const eatingGroup = (table, chairs, rug) => {
  const { w, d, turn } = lying(table)
  const places = chairs.length ? chairsAround(table, chairs) : []
  const parts = [at(table, 0, 0, turn), ...places.map(([x, y, t], i) => at(chairs[i], x, y, t))]
  const without = chairs.slice(places.length)
  const reach = chairs.length ? Math.max(...chairs.map((chair) => chair.depth)) + 0.02 : 0
  if (rug) parts.push(at({ ...rug, ...(rug.flexible ? { width: clamp(w + reach * 2 + 0.3, 1.6, 4), depth: clamp(d + reach * 2 + 0.3, 1.6, 3) } : {}) }, 0, 0))
  // people have to get behind the chairs, and pull them out
  const pull = 0.5
  const zones = [
    zone(0, d / 2 + reach + pull / 2, w, pull, 2, 'behind the chairs'),
    zone(0, -(d / 2 + reach + pull / 2), w, pull, 2, 'behind the chairs'),
    zone(w / 2 + reach + pull / 2, 0, pull, d, 1.5, 'at the end of the table'),
    zone(-(w / 2 + reach + pull / 2), 0, pull, d, 1.5, 'at the end of the table'),
  ]
  const free = { parts, zones, cost: 0, without }

  // In a small room one long side can stand at the wall
  const front = chairs.slice(0, Math.max(1, Math.floor((w - 0.06) / ((chairs[0]?.width || 0.5) + 0.08))))
  const atWall = [at(table, 0, d / 2, turn), ...front.map((chair, i) => at(chair, ((i + 0.5) / front.length - 0.5) * w * (front.length === 1 ? 0 : 0.96), d + chair.depth / 2 + 0.02, 180))]
  const ends = chairs.slice(front.length, front.length + 2)
  ends.forEach((chair, i) => atWall.push(at(chair, (i ? -1 : 1) * (w / 2 + chair.depth / 2 + 0.02), d / 2 + 0.03, i ? 270 : 90)))
  const dropped = chairs.slice(front.length + 2)
  const wall = { parts: atWall, zones: [zone(0, d + reach + pull / 2, w, pull, 2, 'behind the chairs')], cost: 2.5 + dropped.length * 4, without: [...dropped, ...(rug ? [rug] : [])] }
  return { name: 'table', main: table, where: 'free', shapes: () => [free], wallShapes: optionsOf(table).shape === 'round' ? [] : [wall] }
}

const deskGroup = (desk, chair) => {
  const { d, turn } = lying(desk)
  const corner = optionsOf(desk).corner === 'yes'
  const deep = corner ? Math.min(0.62, d * 0.45) : d
  const x = corner ? deep / 2 : 0 // beside the wing of a corner desk
  const parts = [at(desk, 0, d / 2, turn)]
  if (chair) parts.push(at(chair, x, deep + chair.depth / 2 + 0.03, 180))
  const behind = deep + (chair ? chair.depth : 0.3)
  return { name: 'desk', main: desk, where: 'wall', shapes: () => [{ parts, zones: [zone(x, behind + 0.26, 0.8, 0.5, 2.6, 'behind the desk chair')], cost: 0, without: [] }] }
}

// ---------- kitchen ----------

// Cooker, fridge and counters side by side, in the order one works: take it
// out of the fridge, wash it, prepare it, cook it. Either along one wall, or
// around a corner.
const kitchenGroup = (items) => {
  const isSink = (item) => item.type === 'counter' && optionsOf(item).sink === 'yes'
  const rank = (item) => ({ fridge: 0, washer: 1, stove: 5 })[item.type] ?? (isSink(item) ? 2 : 3)
  const sorted = [...items].sort((a, b) => rank(a) - rank(b))
  // a plain counter on both sides of the cooker, if there are two
  const plain = sorted.filter((item) => rank(item) === 3)
  if (plain.length > 1) sorted.push(...sorted.splice(sorted.indexOf(plain[0]), 1))

  const row = (list, start, turnedAt) => {
    let x = start
    const out = []
    for (const item of list) {
      out.push(turnedAt === undefined ? at(item, x + item.width / 2, item.depth / 2) : at(item, turnedAt * (item.depth / 2), x + item.width / 2, turnedAt > 0 ? 270 : 90))
      x += item.width + 0.004
    }
    return { out, end: x }
  }
  const total = sorted.reduce((sum, item) => sum + item.width + 0.004, 0)
  const straight = (list) => ({ parts: row(list, -total / 2).out, zones: [zone(0, 0.62 + 0.5, total, 0.95, 3, 'in front of the kitchen')], cost: 0, without: [] })
  const shapes = [straight(sorted), straight([...sorted].reverse())]
  // Around a corner: the first few pieces go along the wall at the side. In
  // the corner itself nobody can stand in front of it, so only a counter can
  // be there, and one that sticks out far enough to be used.
  for (const list of [sorted, [...sorted].reverse()]) {
    for (let split = 1; split < list.length; split++) for (const side of [1, -1]) {
      const [along, into] = [list.slice(split), list.slice(0, split)]
      if (rank(along[0]) !== 3 || along[0].width < 0.95) continue
      const first = row(along, 0)
      const wide = first.end
      const parts = first.out.map((part) => ({ ...part, x: side * (part.x - wide / 2) }))
      const second = row([...into].reverse(), 0.64, side)
      parts.push(...second.out.map((part) => ({ ...part, x: part.x - (side * wide) / 2 })))
      shapes.push({
        parts,
        zones: [zone(side * 0.35, 1.1, Math.max(0.6, wide - 0.7), 0.9, 3, 'in front of the kitchen'), zone(side * (0.62 + 0.45 - wide / 2), (0.7 + second.end) / 2, 0.9, second.end - 0.7, 3, 'in front of the kitchen')],
        cost: total > 3.4 ? 0.3 : 1,
        without: [],
        corner: -side, // only possible where the other wall begins: left or right
      })
    }
  }
  return { name: 'kitchen', main: sorted.find((item) => item.type === 'stove') || sorted[0], where: 'wall', shapes: () => shapes }
}

// ---------- single pieces ----------

// how much floor is needed in front of what stands at a wall, and how badly
const inFront = {
  wardrobe: [0.9, 3.4, 'in front of the wardrobe'],
  drawers: [0.8, 2.4, 'in front of the drawers'],
  dressing: [0.85, 2.4, 'in front of the dressing table'],
  cabinet: [0.7, 2, 'in front of the cabinet'],
  shelf: [0.6, 1.6, 'in front of the shelf'],
  rack: [0.6, 1.6, 'in front of the rack'],
  showcase: [0.6, 1.6, 'in front of the showcase'],
  console: [0.6, 1.2, 'in front of the console'],
  washer: [0.8, 2.4, 'in front of the washing machine'],
  fridge: [0.85, 2.6, 'in front of the fridge'],
  stove: [0.9, 2.8, 'in front of the cooker'],
  counter: [0.9, 2.6, 'in front of the counter'],
  toilet: [0.55, 3.2, 'in front of the toilet'],
  basin: [0.6, 3, 'in front of the basin'],
  bathtub: [0.6, 2.6, 'beside the bathtub'],
  shower: [0.6, 3, 'in front of the shower'],
  mirror: [0.7, 1.4, 'in front of the mirror'],
  bench: [0.5, 1, 'in front of the bench'],
}

const singleGroup = (item) => {
  const { w, d, turn } = lying(['bathtub', 'toilet', 'shower'].includes(item.type) ? { ...item, depth: Math.min(item.depth, item.width * 1.2) } : item)
  const real = turn ? d : item.depth
  const [need, weight, why] = inFront[item.type] || [0.5, 1, 'in front of it']
  const make = (own, cost) => {
    const wide = turn ? own.depth : own.width
    return { parts: [at(own, 0, real / 2 + 0.005, turn)], zones: [zone(0, real + need / 2, wide, need, weight, why)], cost, without: [] }
  }
  const shapes = [make(item, 0)]
  // no size was asked for: a narrower one is better than a blocked door
  if (item.flexible && !turn && ['wardrobe', 'cabinet', 'shelf', 'showcase', 'drawers', 'dressing', 'console', 'rack', 'counter'].includes(item.type)) {
    for (const [part, cost] of [[0.82, 1], [0.65, 2]]) shapes.push(make({ ...item, width: Math.max(0.6, Math.round(w * part * 20) / 20) }, cost))
  }
  // a toilet needs elbow room on both sides
  if (item.type === 'toilet') for (const side of [-1, 1]) shapes[0].zones.push(zone(side * (w / 2 + 0.1), d / 2, 0.18, d, 1.6, 'beside the toilet'))
  return { name: item.type, main: item, where: 'wall', shapes: () => shapes }
}

// Something for a corner: a plant, a lamp, a basket. Or a place to read: an
// armchair turned to the room, with what stands beside it.
const cornerGroup = (item) => ({ name: item.type, main: item, where: 'corner', shapes: () => [{ parts: [at(item, 0, 0)], zones: [], cost: 0, without: [] }] })

const readingGroup = (chair, lamp, side, pouf) => {
  const parts = [at(chair, 0, 0)]
  if (side) parts.push(at(side, chair.width / 2 + side.width / 2 + 0.05, -0.05))
  if (lamp) parts.push(at(lamp, -(chair.width / 2 + lamp.width / 2 + 0.03), -chair.depth / 2 + lamp.depth / 2))
  if (pouf) parts.push(at(pouf, 0, chair.depth / 2 + pouf.depth / 2 + 0.25))
  const plain = { parts: [at(chair, 0, 0)], zones: [zone(0, chair.depth / 2 + 0.3, 0.6, 0.5, 1.5, 'in front of the armchair')], cost: 3, without: [lamp, side, pouf].filter(Boolean) }
  return { name: 'reading', main: chair, where: 'corner', turned: true, shapes: () => (parts.length > 1 ? [{ parts, zones: plain.zones, cost: 0, without: [] }, plain] : [{ ...plain, cost: 0 }]) }
}

// ---------- sorting the list ----------

export const hangs = new Set(['curtain', 'picture', 'clock', 'ac', 'fan', 'pendant', 'ceilinglight', 'tubelight', 'walllight', 'switchboard', 'tablelamp', 'vase'])

// Returns { groups, later }: the groups, the most important ones first, and
// what is only added at the end because it hangs or stands on something.
const makeGroups = (items) => {
  const left = items.filter((item) => !hangs.has(item.type) && !(item.type === 'mirror' && item.lift > 0))
  const later = items.filter((item) => !left.includes(item))
  const take = (...types) => {
    const i = left.findIndex((item) => types.includes(item.type))
    return i < 0 ? null : left.splice(i, 1)[0]
  }
  const takeAll = (types, most = 99) => {
    const out = []
    while (out.length < most) {
      const next = take(...types)
      if (!next) break
      out.push(next)
    }
    return out
  }
  const groups = []

  // sofas first, because rugs, lamps and the television belong to them
  const sofas = takeAll(['sofa']).sort((a, b) => b.width - a.width)
  const armchairs = seats
  if (!sofas.length && left.some((item) => ['coffee', 'tvunit', 'tv'].includes(item.type)) && !left.some((item) => ['bed', 'bunk'].includes(item.type))) {
    // two armchairs in front of a television are a place to sit too
    const only = take(...armchairs)
    if (only) sofas.push(only)
  }
  const manyRugs = left.filter((item) => item.type === 'rug').length
  if (sofas.length) {
    const [sofa, second, ...more] = sofas
    groups.push(
      sittingGroup({ sofa, second, unit: take('tvunit'), tv: take('tv'), coffee: take('coffee'), rug: take('rug'), chairs: takeAll(armchairs, 2), sides: takeAll(['side'], 2), lamp: take('floorlamp'), pouf: take('pouf') })
    )
    for (const extra of more) groups.push(sittingGroup({ sofa: extra, chairs: [], sides: [] }))
  }

  const beds = takeAll(['bed', 'bunk', 'charpai']).sort((a, b) => b.width - a.width)
  const twins = beds.length === 2 && beds.every((bed) => bed.width <= 1.25 && bed.type !== 'bunk')
  if (twins) groups.push(twinGroup(beds, takeAll(['bedside'], 2), take('rug')))
  else for (const bed of beds) groups.push(bedGroup(bed, takeAll(['bedside'], 2), sofas.length && manyRugs < 2 ? null : take('rug'), bed.width > 1.25 ? take('bench') : null))

  const desks = takeAll(['desk'])
  const tables = takeAll(['table'])
  for (const desk of desks) groups.push(deskGroup(desk, take('office') || (tables.length && left.filter((item) => item.type === 'chair').length < 3 ? null : take('chair', 'stool'))))

  const kitchen = left.filter((item) => ['fridge', 'stove', 'counter'].includes(item.type)).length
  if (kitchen > 1) groups.push(kitchenGroup(takeAll(['fridge', 'stove', 'counter', 'washer'])))

  tables.forEach((table, i) => {
    const chairs = left.filter((item) => ['chair', 'stool'].includes(item.type))
    groups.push(eatingGroup(table, takeAll(['chair', 'stool'], Math.ceil(chairs.length / (tables.length - i))), take('rug')))
  })

  const [unit, tv] = [take('tvunit'), take('tv')]
  if (unit || tv) groups.push(screenGroup(unit, tv))

  for (const chair of takeAll([...armchairs])) groups.push(readingGroup(chair, take('floorlamp'), take('side'), take('pouf')))
  for (const item of left) {
    const small = ['plant', 'floorlamp', 'basket', 'pouf', 'stool', 'side', 'chair', 'office'].includes(item.type)
    if (item.type === 'rug') groups.push({ ...cornerGroup(item), where: 'free' })
    else groups.push(small ? cornerGroup(item) : singleGroup(item))
  }
  for (const group of groups) group.weight = importance[group.main.type] ?? 40
  return { groups: groups.sort((a, b) => b.weight - a.weight), later }
}

export default makeGroups
