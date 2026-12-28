// Finds the best layouts for a room.
//
// Every group of furniture (groups.jsx) is tried at many places along every
// wall. A place gets points for what is bad about it: a blocked window, a
// wardrobe that cannot be opened, a sofa with its back to the door. The
// groups are placed one after another, the most important one first, and the
// few dozen best halves of a layout are kept at every step (this is called a
// beam search). So the best place for the wardrobe is found together with
// the best place for the bed, not after it.
//
// It is not an AI that guesses: a layout it returns has no overlaps and no
// blocked doors, and it can say why every piece is where it is.
//
// The idea follows "Make it Home" (Yu and others, 2011), which also turns
// the rules of interior design into points.

import { footprints, hitsWall, overlap, pieceCorners, solid } from '../canvas/clearance.jsx'
import { analyze } from '../canvas/review.jsx'
import finish from './finish.jsx'
import makeGroups from './groups.jsx'
import { importance } from './kinds.jsx'
import toRoom, { depthFrom, isInside, pointAt } from './room.jsx'

const BEAM = 90 // unfinished layouts that are kept
const PLACES = 90 // places that are kept for a group
const STEP = 0.2 // metres between two places along a wall
const TALL = 1.05 // higher than this hides a window

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const boxOf = (shape) => {
  const [xs, ys] = [shape.map((p) => p.x), shape.map((p) => p.y)]
  return { shape, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
}
const boxesMeet = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1
const covers = (box, p) => {
  if (p.x < box.x0 || p.x > box.x1 || p.y < box.y0 || p.y > box.y1) return false
  // inside a shape without dents: on the same side of all its edges
  let sign = 0
  for (let i = 0; i < box.shape.length; i++) {
    const [a, b] = [box.shape[i], box.shape[(i + 1) % box.shape.length]]
    const side = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
    if (side !== 0) {
      if (sign && side > 0 !== sign > 0) return false
      sign = side
    }
  }
  return true
}

// 16 points spread over a strip of floor
const pointsOf = (shape) => {
  const [a, b, , d] = shape
  const out = []
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) out.push({ x: a.x + ((b.x - a.x) * (i + 0.5) + (d.x - a.x) * (j + 0.5)) / 4, y: a.y + ((b.y - a.y) * (i + 0.5) + (d.y - a.y) * (j + 0.5)) / 4 })
  return out
}
// A little in the way is a matter of taste. A wardrobe that cannot be opened
// at all is a mistake, so that costs much more.
const zoneCost = (weight, share) => {
  if (share < 0.05) return 0
  if (weight < 2.4) return weight * share * (share > 0.45 ? 1.6 : 1)
  return weight * share * (share > 0.7 ? 2.4 : share > 0.25 ? 1.8 : 1.2)
}

// A rug may not climb up a wall or lie where the door swings. Its sides move
// in until all of it lies on free floor; a rug with a fixed size is pushed
// aside instead. Returns null when too little of it is left.
const fitRug = (rug, room) => {
  const angle = (rug.rotation * Math.PI) / 180
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const at = (x, y) => ({ x: rug.x + x * cos - y * sin, y: rug.y + x * sin + y * cos })
  const swings = room.doors.filter((door) => door.blocked.length > 1).map((door) => boxOf(door.blocked[0]))
  const bad = (p) => !isInside(p, room.corners) || swings.some((swing) => covers(swing, p))
  const ends = [-rug.width / 2, rug.width / 2, -rug.depth / 2, rug.depth / 2]
  const edgeOf = (i) => {
    const out = ends[i] + (i % 2 ? 0.05 : -0.05)
    const [a, b] = i < 2 ? [ends[2], ends[3]] : [ends[0], ends[1]]
    return [a, (a + b) / 2, b].map((v) => (i < 2 ? at(out, v) : at(v, out)))
  }
  for (let guard = 0; guard < 60; guard++) {
    const count = [0, 1, 2, 3].map((i) => edgeOf(i).filter(bad).length)
    const most = Math.max(...count)
    if (!most) break
    const i = count.indexOf(most)
    ends[i] += i % 2 ? -0.06 : 0.06
    if (!rug.flexible) ends[i ^ 1] += i % 2 ? -0.06 : 0.06
    if (ends[1] - ends[0] < 0.9 || ends[3] - ends[2] < 0.8 || guard === 59) return null
  }
  let [width, depth] = [ends[1] - ends[0], ends[3] - ends[2]]
  if (Math.abs(rug.width - rug.depth) < 0.01) width = depth = Math.min(width, depth) // round ones stay round
  return { ...rug, ...at((ends[0] + ends[1]) / 2, (ends[2] + ends[3]) / 2), width, depth }
}

// Turns a group's own coordinates into places in the room. Returns null when
// it does not fit there.
const place = (group, shape, origin, angle, room, side) => {
  const [cos, sin] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)]
  const world = (x, y) => ({ x: origin.x + x * cos - y * sin, y: origin.y + x * sin + y * cos })
  let pieces = shape.parts.map(({ item, x, y, turn, lift }) => ({ ...item, ...world(x, y), rotation: (((angle + turn) % 360) + 360) % 360, lift: lift ?? item.lift ?? 0 }))
  const standing = pieces.filter(solid)
  const solids = standing.flatMap((piece) => footprints(piece).map((outline) => ({ ...boxOf(outline), piece })))

  for (const { shape: outline } of solids) if (!outline.every((p) => isInside(p, room.corners, 0.012))) return null
  if (room.corners.length > 4 && standing.some((piece) => hitsWall(piece, room.bands))) return null
  for (const door of room.doors) {
    for (const blocked of door.blocked) {
      const box = boxOf(blocked)
      if (solids.some((s) => boxesMeet(s, box) && overlap(s.shape, blocked, 0.01))) return null
    }
  }

  let cost = shape.cost
  for (const rug of pieces.filter((piece) => piece.type === 'rug')) {
    const real = fitRug(rug, room)
    if (real) {
      pieces = pieces.map((piece) => (piece === rug ? real : piece))
      cost += Math.min(1.2, 1.5 * (1 - (real.width * real.depth) / (rug.width * rug.depth)) + 0.5 * far(real, rug))
    } else {
      if (pieces.length === 1) return null
      pieces = pieces.filter((piece) => piece !== rug)
      shape = { ...shape, without: [...shape.without, rug] }
      cost += 2
    }
  }

  const zones = shape.zones.map((zone) => {
    const outline = pieceCorners({ ...world(zone.x, zone.y), width: zone.w, depth: zone.d, rotation: angle })
    return { ...zone, ...boxOf(outline), points: pointsOf(outline) }
  })
  for (const zone of zones) zone.outside = zone.points.map((p) => !isInside(p, room.corners))
  for (const zone of zones) cost += zoneCost(zone.weight, zone.outside.filter(Boolean).length / 16)

  for (const { entry } of room.doors) {
    const inWay = solids.filter((s) => boxesMeet(s, entry))
    if (inWay.length) cost += zoneCost(2.8, entry.points.filter((p) => inWay.some((s) => covers(s, p))).length / 16)
  }

  // tall furniture in front of a window takes the daylight away
  for (const window of room.windows) {
    const strip = [pointAt(window.side, window.from, 0), pointAt(window.side, window.to, 0), pointAt(window.side, window.to, 0.45), pointAt(window.side, window.from, 0.45)]
    const box = boxOf(strip)
    for (const s of solids) {
      if (s.piece.height < TALL || !boxesMeet(s, box) || !overlap(s.shape, strip, 0.02)) continue
      const across = s.shape.map((p) => (p.x - window.side.origin.x) * window.side.e.x + (p.y - window.side.origin.y) * window.side.e.y)
      const share = (Math.min(window.to, Math.max(...across)) - Math.max(window.from, Math.min(...across))) / window.width
      cost += share * (s.piece.type === 'bed' ? 1.6 : s.piece.height > 1.5 ? 7 : 3)
    }
  }
  return { group, shape, pieces, solids, zones, cost, side, origin, angle }
}

// ---------- taste ----------

const frontOf = (piece) => ({ x: -Math.sin((piece.rotation * Math.PI) / 180), y: Math.cos((piece.rotation * Math.PI) / 180) })

// What people like and dislike about a place, apart from what fits
const tasteOf = (spot, along, wide, room) => {
  const { group, side, pieces } = spot
  const main = pieces.find((piece) => piece.key === group.main.key) || pieces[0]
  const front = frontOf(main)
  let cost = 0

  if (side && ['bed', 'sofa', 'tv', 'cabinet', 'console', 'desk'].includes(group.name)) {
    // in the middle of the wall, or below a window, looks intended
    const middles = [side.length / 2, ...side.openings.filter((o) => o.type === 'window').map((o) => o.at)]
    const off = Math.min(...middles.map((m) => Math.abs(along - m)))
    cost += off < 0.06 ? 0 : Math.min(0.5, 0.18 + off * 0.18)
  }
  if (side) {
    // a gap that is too small to use only collects dust
    for (const gap of [along - wide / 2, side.length - along - wide / 2]) if (gap > 0.07 && gap < 0.42) cost += 0.35
  }

  for (const door of room.doors) {
    const way = { x: door.centre.x - main.x, y: door.centre.y - main.y }
    const distance = Math.hypot(way.x, way.y) || 1
    const facing = (way.x * front.x + way.y * front.y) / distance // 1 looks at the door, -1 has it behind
    const aside = Math.abs(way.x * front.y - way.y * front.x)
    if (group.name === 'bed') {
      // see who comes in, but do not lie with the feet to the door
      if (facing < 0.1) cost += 0.9
      if (facing > 0.8 && aside < main.width / 2) cost += 0.8
      cost += Math.max(0, 2.4 - distance) * 0.7
    }
    if (group.name === 'sofa' && facing < -0.3) cost += 0.9
    if (group.name === 'desk' && facing < 0) cost += 0.3
    if (group.name === 'toilet') cost += facing > 0.75 && aside < 0.7 ? 1.4 : Math.max(0, 1.5 - distance) * 0.6
    if (group.name === 'basin') cost += Math.min(1, distance * 0.15)
    if (['shower', 'bathtub'].includes(group.name)) cost += Math.max(0, 2 - distance) * 0.6
    if (['wardrobe', 'shelf', 'showcase', 'cabinet'].includes(group.name)) cost += Math.max(0, 1.1 - distance) * 0.8
    if (['console', 'mirror'].includes(group.name)) cost += Math.min(1, distance * 0.18)
    if (['plant', 'reading', 'floorlamp'].includes(group.name)) cost += Math.max(0, 1.4 - distance) * 0.7
  }

  if (group.name === 'basin' && side) {
    // a mirror hangs above it, so there should be wall on both sides
    if (side.openings.some((o) => along + 0.4 > o.from && along - 0.4 < o.to)) cost += 1.2
    if (Math.min(along, side.length - along) < 0.4) cost += 0.6
  }

  if (room.windows.length) {
    const near = Math.min(...room.windows.map((w) => far(w.centre, main)))
    if (group.name === 'desk') cost += Math.min(1.6, Math.max(0, near - 0.9) * 0.45)
    if (group.name === 'reading') cost += Math.min(1.2, Math.max(0, near - 1) * 0.35)
    if (group.name === 'plant') cost += Math.min(0.9, Math.max(0, near - 1.2) * 0.25)
    if (group.name === 'table') cost += Math.min(0.5, near * 0.08)
  }
  if (group.screen || group.name === 'tv') {
    const screen = pieces.find((piece) => ['tv', 'tvunit'].includes(piece.type))
    const look = frontOf(screen)
    for (const window of room.windows) {
      // light behind the screen blinds, light in front of it is mirrored
      const n = window.side.n
      const facing = n.x * look.x + n.y * look.y
      if (facing > 0.7 && window.side === side) cost += Math.abs(along - window.at) < (window.width + screen.width) / 2 ? 2.4 : 0.5
      if (facing < -0.7) cost += 0.5
    }
  }
  if (group.name === 'kitchen') {
    for (const window of room.windows) {
      const near = (type) => pieces.filter((piece) => piece.type === type).some((piece) => far(piece, window.centre) < window.width / 2 + 0.2)
      if (near('stove')) cost += 1.6
    }
  }
  if (group.where === 'corner') {
    const corner = Math.min(...room.corners.map((c) => far(c, main)))
    cost += Math.max(0, corner - 0.75) * 0.5
  }
  return cost
}

// How two groups get along: { cost } or null when they stand in each other
const together = (spot, other) => {
  for (const a of spot.solids) for (const b of other.solids) if (boxesMeet(a, b) && overlap(a.shape, b.shape, 0.005)) return null
  let cost = 0
  for (const [one, two] of [[spot, other], [other, spot]]) {
    for (const zone of one.zones) {
      const inWay = two.solids.filter((s) => boxesMeet(s, zone))
      if (!inWay.length) continue
      const covered = zone.points.filter((p, i) => !zone.outside[i] && inWay.some((s) => covers(s, p))).length
      cost += zoneCost(zone.weight, covered / 16)
    }
  }

  // a television is for somebody: in front of the bed, looking back at it
  const pair = (a, b) => (spot.group.name === a && other.group.name === b ? [spot, other] : spot.group.name === b && other.group.name === a ? [other, spot] : null)
  const watching = pair('tv', 'bed')
  if (watching) {
    const [screen, bed] = watching.map((s) => s.pieces.find((piece) => piece.key === s.group.main.key))
    const look = frontOf(bed)
    const way = { x: screen.x - bed.x, y: screen.y - bed.y }
    const ahead = way.x * look.x + way.y * look.y
    const aside = Math.abs(way.x * look.y - way.y * look.x)
    const back = frontOf(screen)
    cost += ahead > 0 ? Math.min(2, aside * 0.8) : 3
    if (back.x * look.x + back.y * look.y > -0.9) cost += 1
  }
  // a mirror hangs over the basin, not beside a shower
  const washing = pair('basin', 'shower') || pair('basin', 'wardrobe') || pair('basin', 'cabinet')
  if (washing && washing[0].side === washing[1].side && Math.abs(washing[0].along - washing[1].along) < washing[1].pieces[0].width / 2 + 0.4) cost += 1
  // eating and sitting are two places, a lamp or plant stands beside one
  if (pair('table', 'sofa')) cost += Math.max(0, 2.6 - far(spot.origin, other.origin)) * 0.3
  if (pair('floorlamp', 'sofa') || pair('floorlamp', 'reading') || pair('basket', 'wardrobe') || pair('mirror', 'wardrobe')) {
    const [a, b] = [spot, other].map((s) => s.pieces.find((piece) => piece.key === s.group.main.key))
    cost += Math.max(0, far(a, b) - 1.4) * 0.3
  }
  return { cost }
}

// ---------- wishes ----------

// What the user asked for: { who, where } with where = 'window', 'door',
// 'corner', 'middle', 'away' or the name of a wall; or { who, beside: other
// kind of furniture }. Not doing it costs more than any matter of taste.
const wishCost = (spot, along, wishes, room) => {
  let total = 0
  for (const wish of wishes) {
    let cost = 0
    const piece = spot.pieces.find((p) => p.type === wish.who || p.key === wish.who)
    if (!piece || wish.beside) continue
    const { side } = spot
    if (wish.where === 'window' && room.windows.length) {
      const near = Math.min(...room.windows.map((w) => far(w.centre, piece)))
      cost += Math.min(7, Math.max(0, near - piece.depth / 2 - 0.55) * 4)
    } else if (wish.where === 'door' && room.doors.length) cost += Math.min(7, Math.max(0, Math.min(...room.doors.map((d) => far(d.centre, piece))) - 1.4) * 3.5)
    else if (wish.where === 'away' && room.doors.length) cost += Math.max(0, 3 - Math.min(...room.doors.map((d) => far(d.centre, piece)))) * 3
    else if (wish.where === 'corner') cost += Math.min(7, Math.max(0, Math.min(...room.corners.map((c) => far(c, piece))) - Math.hypot(piece.width, piece.depth) / 2 - 0.12) * 5)
    else if (wish.where === 'middle') cost += far(piece, { x: room.middle.x, y: room.middle.y }) * 3
    else if (['back', 'front', 'left', 'right'].includes(wish.where)) {
      // the wall the piece itself stands at: a sofa opposite the television
      // is not at the wall its group was placed on
      const wall = room.sides.filter((s) => s.name === wish.where)
      const reach = Math.min(...wall.map((s) => Math.abs((piece.x - s.origin.x) * s.n.x + (piece.y - s.origin.y) * s.n.y)))
      if (side || spot.group.where !== 'wall') cost += Math.min(9, Math.max(0, reach - piece.depth / 2 - 0.12) * 6)
      const back = frontOf(piece)
      if (wall.length && piece.type !== 'table' && back.x * wall[0].n.x + back.y * wall[0].n.y < 0.7) cost += 3
    }
    // what was asked for just now ("move the bed to the left wall") is an order
    total += cost * (wish.now ? 5 : 1.6)
  }
  return total
}

const besideCost = (spots, wishes) => {
  let total = 0
  const all = spots.flatMap((s) => s.pieces)
  for (const wish of wishes) {
    if (!wish.beside) continue
    let cost = 0
    const [a, b] = [all.find((p) => p.type === wish.who || p.key === wish.who), all.find((p) => p.type === wish.beside)]
    if (!a || !b) continue
    if (wish.opposite) {
      const look = frontOf(b)
      const way = { x: a.x - b.x, y: a.y - b.y }
      cost += way.x * look.x + way.y * look.y < 0.8 ? 5 : Math.min(4, Math.abs(way.x * look.y - way.y * look.x) * 2)
    } else cost += Math.min(6, Math.max(0, far(a, b) - (Math.max(a.width, a.depth) + Math.max(b.width, b.depth)) / 2 - 0.3) * 3)
    total += cost * (wish.now ? 4 : 1.4)
  }
  return total
}

// ---------- all places for one group ----------

const extentOf = (shape) => {
  let [low, high] = [Infinity, -Infinity]
  for (const { item, x, turn } of shape.parts) {
    if (item.height < 0.05 && shape.parts.length > 1) continue
    const angle = (turn * Math.PI) / 180
    const half = (Math.abs(Math.cos(angle)) * item.width + Math.abs(Math.sin(angle)) * item.depth) / 2
    ;[low, high] = [Math.min(low, x - half), Math.max(high, x + half)]
  }
  return [low, high]
}

const placesFor = (group, room, wishes, before) => {
  const found = []
  const old = before?.get(group.main.key)
  const keep = (spot, along, wide) => {
    if (!spot) return
    spot.cost += tasteOf(spot, along, wide, room) + wishCost(spot, along, wishes, room)
    if (old) {
      // in a room that is arranged already, things stay where they are if they can
      const main = spot.pieces.find((piece) => piece.key === group.main.key)
      const firm = wishes.some((wish) => wish.now) ? 0.35 : 1
      if (main) spot.cost += firm * (Math.min(2.4, far(main, old) * 1.2) + (Math.abs(((main.rotation - old.rotation + 540) % 360) - 180) > 5 ? 0.8 : 0))
    }
    spot.along = along
    found.push(spot)
  }

  const alongWalls = (shapesOf) => {
    for (const side of room.sides) {
      const depths = [...new Set([0.2, 0.5, 0.8].map((t) => Math.round(depthFrom(pointAt(side, side.length * t, 0.01), side.n, room.corners) * 50) / 50))]
      for (const shape of shapesOf(depths)) {
        const [low, high] = extentOf(shape)
        const wide = high - low
        const [from, to] = [-low + 0.012, side.length - high - 0.012]
        if (to < from - 0.02) continue
        const spots = new Set()
        const add = (along) => along >= from - 0.02 && along <= to + 0.02 && spots.add(Math.round(Math.min(Math.max(along, from), to) * 1000) / 1000)
        if (shape.corner) add(shape.corner < 0 ? from : to)
        else {
          add(side.length / 2)
          add(from)
          add(to)
          // with exactly enough space to walk past
          for (const zone of shape.zones) {
            add(Math.max(from, -(zone.x - zone.w / 2) + 0.01))
            add(Math.min(to, side.length - (zone.x + zone.w / 2) - 0.01))
          }
          for (const o of side.openings) {
            if (o.type === 'window') add(o.at)
            add(o.from - high - 0.08)
            add(o.to - low + 0.08)
            // the middle of what is left beside a door
            if (o.type === 'door') for (const [a, b] of [[0, o.from], [o.to, side.length]]) if (b - a > wide) add((a + b) / 2)
          }
          for (let along = from; along < to; along += STEP) add(along)
        }
        for (const along of spots) keep(place(group, shape, pointAt(side, along), side.rotation, room, side), along, wide)
      }
    }
  }

  if (group.where === 'wall') alongWalls(group.shapes)
  if (group.wallShapes) alongWalls(() => group.wallShapes)
  if (group.where === 'free') {
    const [xs, ys] = [room.corners.map((c) => c.x), room.corners.map((c) => c.y)]
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const grid = (a, b) => [(a + b) / 2, ...Array.from({ length: Math.max(0, Math.floor((b - a - 0.8) / 0.3)) }, (_, i) => a + 0.4 + i * 0.3)]
    for (const shape of group.shapes([])) {
      for (const angle of [0, 90]) for (const x of grid(x0, x1)) for (const y of grid(y0, y1)) {
        const spot = place(group, shape, { x, y }, angle, room, null)
        if (spot) spot.cost += Math.min(0.8, far({ x, y }, room.middle) * 0.12)
        keep(spot, 0, 0)
      }
    }
  }
  if (group.where === 'corner') {
    for (const shape of group.shapes([])) {
      const main = shape.parts[0].item
      if (group.turned) {
        // an armchair stands in the corner at 45 degrees, looking into the room
        const reach = (main.width + main.depth) / 2 / Math.SQRT2 + 0.06
        for (const side of room.sides) {
          const [a, b] = [pointAt(side, reach, reach), pointAt(side, side.length - reach, reach)]
          keep(place(group, shape, a, side.rotation - 45, room, null), 0, 0)
          keep(place(group, shape, b, side.rotation + 45, room, null), 0, 0)
        }
      }
      for (const side of room.sides) {
        const half = main.width / 2 + 0.06
        for (let along = half; along <= side.length - half + 0.001; along += 0.25) keep(place(group, shape, pointAt(side, along, main.depth / 2 + 0.05), side.rotation, room, null), 0, 0)
        keep(place(group, shape, pointAt(side, side.length - half, main.depth / 2 + 0.05), side.rotation, room, null), 0, 0)
      }
    }
  }

  // The best ones, but of every wall at least some: what is best for this
  // group alone may be in the way of the others.
  found.sort((a, b) => a.cost - b.cost)
  const perWall = new Map()
  return found.filter((spot, i) => {
    const wall = spot.side?.id ?? `${Math.round(spot.origin.x)},${Math.round(spot.origin.y)}`
    const count = perWall.get(wall) || 0
    perWall.set(wall, count + 1)
    return i < PLACES * 0.6 || count < 12
  }).slice(0, PLACES * 1.6)
}

// ---------- the search ----------

const pause = () => new Promise((resolve) => setTimeout(resolve, 0))

// Everything that belongs to a group
const membersOf = (group) => {
  const shapes = [...group.shapes([2.6, 3.2, 4, 5, 6.5]), ...(group.wallShapes || [])]
  const items = shapes.flatMap((shape) => [...shape.parts.map((part) => part.item), ...shape.without])
  return [...new Map([group.main, ...items].map((item) => [item.key, item])).values()]
}

// room: { walls, openings } like in the editor. items: what to place, see
// talk.jsx. before: where the pieces were until now, a Map from their key to
// { x, y, rotation }. Returns up to `count` layouts, the best one first:
//   { pieces, without, cost, score, spots, room, review }
const arrange = async ({ walls, openings }, items, { wishes = [], before = null, count = 3 } = {}) => {
  const room = toRoom({ walls, openings })
  if (!room) return []
  for (const door of room.doors) door.entry = { ...boxOf(door.entry), points: pointsOf(door.entry) }
  room.middle = { x: room.corners.reduce((s, c) => s + c.x, 0) / room.corners.length, y: room.corners.reduce((s, c) => s + c.y, 0) / room.corners.length }

  const { groups, later } = makeGroups(items)
  for (const group of groups) {
    group.places = placesFor(group, room, wishes, before)
    await pause() // let the page breathe
  }

  let states = [{ spots: [], without: [], cost: 0 }]
  // where the most important group stands, so that the options differ
  const keyOf = (state) => (state.spots[0] ? `${state.spots[0].side?.id ?? 'free'}` : 'none')
  for (const group of groups) {
    const next = []
    for (const state of states) {
      for (const spot of group.places) {
        let cost = state.cost + spot.cost
        for (const other of state.spots) {
          const pair = together(spot, other)
          if (!pair) {
            cost = Infinity
            break
          }
          cost += pair.cost
        }
        if (cost < Infinity) next.push({ spots: [...state.spots, spot], without: [...state.without, ...spot.shape.without], cost })
      }
      next.push({ spots: state.spots, without: [...state.without, ...membersOf(group)], cost: state.cost + 5 + group.weight * 0.13 })
    }
    next.sort((a, b) => a.cost - b.cost)
    // every wall for the main piece gets its share, or a wall with hundreds
    // of good places would leave no room for another option
    const perKey = new Map()
    states = next.filter((state) => {
      const n = perKey.get(keyOf(state)) || 0
      perKey.set(keyOf(state), n + 1)
      return state.cost < next[0].cost + 14 && n < BEAM / 2.4
    }).slice(0, BEAM * 1.6)
    await pause()
  }

  // Walk through the best ones for real (Waqas's layout review): can every
  // piece be reached from the door?
  for (const state of states) state.cost += besideCost(state.spots, wishes)
  states.sort((a, b) => a.cost - b.cost)
  let finalists = []
  const seen = new Map()
  for (const state of states) {
    const n = seen.get(keyOf(state)) || 0
    if (n >= 14 || finalists.length >= 48) continue
    seen.set(keyOf(state), n + 1)
    finalists.push(state)
  }
  const judge = (state) => {
    state.review = analyze({ walls, openings, furniture: state.spots.flatMap((spot) => spot.pieces) })
    state.total = state.cost + (100 - (state.review.score ?? 90)) / 9 + Math.max(0, 92 - (state.review.reachable ?? 92)) * 0.04
    return state
  }
  for (const [i, state] of finalists.entries()) {
    judge(state)
    if (i % 8 === 7) await pause()
  }
  finalists.sort((a, b) => a.total - b.total)

  // An option that leaves out the bed is no option when there is one with it
  const missing = (state) => state.without.reduce((sum, item) => sum + (importance[item.type] ?? 40), 0)
  const least = Math.min(...finalists.map(missing))
  finalists = finalists.filter((state) => missing(state) < least + 60)
  // Nor is one where something stands in the way of a door
  const wrong = (state) => state.review.issues.some(({ penalty }) => penalty >= 25)
  if (!finalists.every(wrong)) finalists = finalists.filter((state) => !wrong(state))

  // The best one of every kind: another wall for the main piece first, then
  // another wall for the second one
  const chosen = []
  const ways = [(state) => keyOf(state), (state) => `${keyOf(state)} ${state.spots[1]?.group.weight >= 60 ? state.spots[1].side?.id : ''}`]
  for (const way of ways) {
    const used = new Set(chosen.map(way))
    for (const state of finalists) {
      if (chosen.length >= count || state.total > finalists[0].total + 10) break
      if (used.has(way(state))) continue
      used.add(way(state))
      chosen.push(state)
    }
  }

  // Then each of them is polished: could one group stand a little better,
  // now that all the others have their places?
  for (const [i, start] of chosen.entries()) {
    let state = start
    for (let g = 0; g < state.spots.length; g++) {
      const others = state.spots.filter((_, k) => k !== g)
      const old = state.spots[g]
      const pairs = (spot) => others.reduce((sum, other) => (sum === Infinity ? sum : sum + (together(spot, other)?.cost ?? Infinity)), spot.cost)
      const before = pairs(old)
      const tries = old.group.places
        // the main piece stays at its wall, or the options become the same
        .filter((spot) => spot !== old && spot.shape.without.length <= old.shape.without.length && (g > 0 || spot.side === old.side))
        .map((spot) => ({ spot, cost: pairs(spot) }))
        .filter(({ cost }) => cost < before + 2.5)
        .sort((a, b) => a.cost - b.cost)
        .slice(0, 9)
      for (const { spot, cost } of tries) {
        const spots = state.spots.map((s, k) => (k === g ? spot : s))
        const next = judge({ ...state, spots, cost: state.cost + cost - before + besideCost(spots, wishes) - besideCost(state.spots, wishes) })
        if (next.total < state.total - 0.05) {
          state = next
          break
        }
      }
      await pause()
    }
    chosen[i] = state
  }
  chosen.sort((a, b) => a.total - b.total)

  return chosen.map((state) => {
    const { pieces, without } = finish(room, state.spots.flatMap((spot) => spot.pieces), later)
    return { pieces, without: [...state.without, ...without], cost: state.total, spots: state.spots, room, review: state.review, score: scoreOf(state.cost, state.review) }
  })
}

// Points out of 100. The review only knows whether things are in the way;
// this also counts how good the places are.
const scoreOf = (cost, review) => Math.round(Math.max(20, Math.min(98, 98 - Math.max(0, cost) * 2.2 - (100 - (review.score ?? 95)) * 0.5)))

export default arrange
