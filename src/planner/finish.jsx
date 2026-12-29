// The last touches of a layout: curtains at the windows, a picture over the
// sofa, a lamp on the bedside table, the fan in the middle of the ceiling.
// They take no space on the floor, so they are added when the furniture has
// its place.

import { feet } from '../lib/units.jsx'
import { pieceCorners } from '../canvas/clearance.jsx'
import { isInside, pointAt } from './room.jsx'

const CEILING = feet(10)
const OPEN = { door: [0, feet(7)], window: [feet(3), feet(7)] } // how high doors and windows are

const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))

// Where a piece is, seen from a wall: from left to right, and how far away
const seenFrom = (side, piece) => {
  const corners = pieceCorners(piece).map((p) => [p.x - side.origin.x, p.y - side.origin.y])
  const along = corners.map(([x, y]) => x * side.e.x + y * side.e.y)
  const out = corners.map(([x, y]) => x * side.n.x + y * side.n.y)
  return { from: Math.min(...along), to: Math.max(...along), off: Math.min(...out) }
}

// The stretches of a wall where nothing is between two heights
const freeOn = (side, low, high, pieces) => {
  const taken = side.openings.filter((o) => OPEN[o.type][0] < high && OPEN[o.type][1] > low).map((o) => [o.from - 0.05, o.to + 0.05])
  for (const piece of pieces) {
    if (piece.lift + piece.height <= low || piece.lift >= high) continue
    const { from, to, off } = seenFrom(side, piece)
    if (off < 0.25) taken.push([from, to])
  }
  const free = []
  let from = 0
  for (const [a, b] of taken.sort((p, q) => p[0] - q[0])) {
    if (a > from) free.push([from, a])
    from = Math.max(from, b)
  }
  if (from < side.length) free.push([from, side.length])
  return free
}

const hang = (item, side, along, lift, size = {}) => {
  const piece = { ...item, ...size }
  return { ...piece, ...pointAt(side, along, piece.depth / 2 + 0.004), rotation: (side.rotation + 360) % 360, lift }
}

// ---------- windows ----------

const hangCurtain = (item, window, pieces) => {
  const { side, at } = window
  let half = item.flexible ? window.width / 2 + 0.2 : item.width / 2
  half = Math.min(half, at - 0.02, side.length - at - 0.02)
  let low = 0.02
  for (const piece of pieces) {
    const { from, to, off } = seenFrom(side, piece)
    if (off > item.depth + 0.03 || piece.lift > 1.9 || to < at - half || from > at + half) continue
    if (piece.lift + piece.height < 1.35) low = Math.max(low, piece.lift + piece.height + 0.04) // a short curtain over the sofa
    else half = Math.max(window.width / 2, Math.min(half, Math.max(from - at, at - to) - 0.01)) // a wardrobe beside the window
  }
  const top = Math.min(2.52, CEILING)
  return hang(item, side, at, low, { width: half * 2, height: Math.max(1.2, low > 0.02 || item.flexible ? top - low : item.height) })
}

// ---------- walls ----------

// Pieces a picture or mirror looks good above, and how good
const below = {
  picture: { sofa: 10, bed: 10, console: 8, drawers: 7, cabinet: 7, desk: 5, table: 4, bench: 4, tub: 3, armchair: 3 },
  mirror: { basin: 14, console: 9, drawers: 8, cabinet: 5 },
}

const wallPlaces = (item, room, pieces, count = 1) => {
  const out = []
  const watchers = pieces.filter((piece) => ['sofa', 'bed'].includes(piece.type))
  for (const side of room.sides) {
    const hosts = pieces
      .map((piece) => ({ piece, ...seenFrom(side, piece) }))
      .filter(({ piece, off }) => off < 0.2 && !piece.lift && Math.abs(((piece.rotation - side.rotation + 540) % 360) - 180) < 5)
    const wide = count * item.width + (count - 1) * 0.1
    const add = (middle, lift, points, host) => {
      if (lift + item.height > CEILING - 0.1) return
      const stretch = freeOn(side, lift, lift + item.height, pieces).find(([from, to]) => middle >= from && middle <= to && to - from >= wide + 0.06)
      if (!stretch) return
      const along = clamp(middle, stretch[0] + 0.03 + wide / 2, stretch[1] - 0.03 - wide / 2)
      if (Math.abs(along - middle) > 0.16) return // no longer above it
      const p = pointAt(side, along, 0.1)
      // not where the open door covers it
      if (lift < feet(7) && room.doors.some((door) => door.blocked.length > 1 && isInside(p, door.blocked[0], 0.12))) points -= 6
      out.push({ side, along, lift, points, host })
    }
    for (const { piece, from, to } of hosts) {
      const points = below[item.type]?.[piece.type]
      if (points && wide <= to - from + 0.25) add((from + to) / 2, item.type === 'mirror' ? Math.max(1.08, piece.height + 0.18) : Math.max(item.lift || 1.25, piece.height + 0.2), points, piece)
    }
    const lift = item.lift || 1.3
    for (const [from, to] of freeOn(side, lift, lift + item.height, pieces)) {
      const free = to - from
      let points = Math.min(3, free) * 0.8
      const facing = watchers.some((piece) => -Math.sin((piece.rotation * Math.PI) / 180) * side.n.x + Math.cos((piece.rotation * Math.PI) / 180) * side.n.y < -0.9)
      const behind = hosts.some(({ piece }) => watchers.includes(piece))
      const others = pieces.filter((piece) => ['picture', 'clock', 'mirror', 'tv'].includes(piece.type) && piece.lift > 0.8 && seenFrom(side, piece).off < 0.2).length
      if (item.type === 'clock') points += (facing ? 2 : 0) - (behind ? 2 : 0) - others * 2.5
      if (item.type === 'picture') points -= others * 1.5
      if (item.type === 'mirror') points -= (facing ? 2 : 0) + others
      // above a wardrobe it blows against wood, over the bed on the pillow
      if (item.type === 'ac' && pieces.some((piece) => piece.height > 1.6 && !piece.lift && seenFrom(side, piece).off < 0.3 && seenFrom(side, piece).from < (from + to) / 2 + item.width / 2 && seenFrom(side, piece).to > (from + to) / 2 - item.width / 2)) points -= 4
      if (item.type === 'ac') points += (side.openings.some((o) => o.type === 'window') ? 1.5 : 0) - (behind ? 3 : 0) + (side.openings.some((o) => o.type === 'door') ? -1 : 0)
      add((from + to) / 2, lift, points)
      if (side.length / 2 > from && side.length / 2 < to) add(side.length / 2, lift, points + 0.2)
    }
  }
  return out.sort((a, b) => b.points - a.points)
}

// ---------- on tables ----------

const stands = {
  tablelamp: ['bedside', 'side', 'desk', 'console', 'drawers', 'cabinet', 'tvunit'],
  vase: ['table', 'coffee', 'console', 'drawers', 'cabinet', 'side', 'bedside', 'desk', 'tvunit'],
}

const standOn = (item, pieces, used) => {
  for (const type of stands[item.type]) {
    for (const host of pieces) {
      if (host.type !== type || used.has(`${host.key} ${item.type}`)) continue
      const small = Math.max(host.width, host.depth) < 0.75
      if (small && [...used].some((key) => key.startsWith(host.key + ' '))) continue
      let [x, y] = [0, 0]
      const lower = item.flexible && (type === 'coffee' || small) ? { width: item.width * 0.6, depth: item.depth * 0.6, height: item.height * 0.6 } : {}
      const size = { ...item, ...(item.type === 'vase' ? lower : {}) }
      if (!small && !['table', 'coffee'].includes(type)) {
        // a lamp at the left end, flowers at the right end, both at the back
        x = (item.type === 'tablelamp' ? -1 : 1) * (host.width / 2 - size.width / 2 - 0.07)
        y = type === 'desk' ? -(host.depth / 2 - size.depth / 2 - 0.05) : 0
        const busy = pieces.some((piece) => piece.type === 'tv' && piece.lift < 1 && far(piece, host) < 0.4 && piece.width / 2 > Math.abs(x) - size.width / 2)
        if (busy) continue
      }
      if (size.width > host.width || size.depth > host.depth + 0.04) continue
      used.add(`${host.key} ${item.type}`)
      const angle = (host.rotation * Math.PI) / 180
      return { ...size, x: host.x + x * Math.cos(angle) - y * Math.sin(angle), y: host.y + x * Math.sin(angle) + y * Math.cos(angle), rotation: host.rotation, lift: (host.lift || 0) + host.height }
    }
  }
  return null
}

// ---------- the ceiling ----------

// The best points for something in the middle of the ceiling: far from the
// walls, near the middle of the room and not beside another lamp or fan
const ceilingPlace = (item, room, pieces, near) => {
  const [xs, ys] = [room.corners.map((c) => c.x), room.corners.map((c) => c.y)]
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const others = pieces.filter((piece) => ['fan', 'pendant', 'ceilinglight'].includes(piece.type))
  let best = null
  for (let i = 1; i < 24; i++) {
    for (let j = 1; j < 24; j++) {
      const p = { x: x0 + ((x1 - x0) * i) / 24, y: y0 + ((y1 - y0) * j) / 24 }
      if (!isInside(p, room.corners)) continue
      const wall = Math.min(...room.sides.map((side) => {
        const along = clamp((p.x - side.origin.x) * side.e.x + (p.y - side.origin.y) * side.e.y, 0, side.length)
        return far(p, pointAt(side, along))
      }))
      if (wall < item.width / 2 + 0.25) continue
      const apart = Math.min(3, ...others.map((other) => far(other, p) - (other.width + item.width) / 2))
      if (apart < 0.15) continue
      const points = Math.min(wall, 2.4) + Math.min(1.2, apart) - far(p, near) * 0.45
      if (!best || points > best.points) best = { ...p, points }
    }
  }
  return best && { ...item, x: best.x, y: best.y, rotation: 0, lift: CEILING - item.height }
}

// Flat lights share the ceiling evenly: one in the middle, two side by side,
// four in the corners, at the same distance from every wall
const lightSpots = (count, room) => {
  const [xs, ys] = [room.corners.map((c) => c.x), room.corners.map((c) => c.y)]
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)]
  const [w, h] = [Math.max(...xs) - x0, Math.max(...ys) - y0]
  const across = Math.max(1, Math.min(count, Math.round(Math.sqrt((count * w) / h))))
  const down = Math.ceil(count / across)
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / across)
    const inRow = row === down - 1 ? count - across * row : across
    return { x: x0 + (w * ((i % across) + 0.5)) / inRow, y: y0 + (h * (row + 0.5)) / down }
  })
}

const hangLight = (item, room, pieces, spot) => {
  const overhead = pieces.filter((piece) => (piece.lift || 0) > 1.6)
  const free = isInside(spot, room.corners) && !overhead.some((piece) => far(piece, spot) < (piece.width + item.width) / 2 + 0.1)
  return free ? { ...item, ...spot, rotation: 0, lift: CEILING - item.height } : ceilingPlace(item, room, pieces, spot)
}

// A switchboard goes beside the door, on the side of the handle, where the
// hand looks for it. Otherwise, or for a second one, anywhere on a wall.
const hangSwitches = (item, room, pieces) => {
  const lift = item.lift || 1.15
  for (const door of room.doors) {
    const { side, from, to } = door
    const hinge = (door.blocked[0][0].x - side.origin.x) * side.e.x + (door.blocked[0][0].y - side.origin.y) * side.e.y
    const gap = item.width / 2 + 0.16 // past the door frame
    const spots = Math.abs(hinge - from) < 0.05 ? [to + gap, from - gap] : [from - gap, to + gap]
    for (const along of spots) {
      const free = freeOn(side, lift, lift + item.height, pieces).some(([a, b]) => along - item.width / 2 >= a && along + item.width / 2 <= b)
      if (free) return hang(item, side, along, lift)
    }
  }
  const place = wallPlaces(item, room, pieces)[0]
  return place && hang(item, place.side, place.along, place.lift)
}

const hangLamp = (item, room, pieces) => {
  const taken = (piece) => pieces.some((other) => other.type === 'pendant' && far(other, piece) < 0.3)
  const table = ['table', 'coffee'].map((type) => pieces.find((piece) => piece.type === type && !taken(piece))).find(Boolean)
  if (table && !pieces.some((piece) => piece.type === 'fan' && far(piece, table) < 1)) {
    const own = item.flexible && table.type === 'table' ? { ...item, height: 1.4 } : item
    return { ...own, x: table.x, y: table.y, rotation: 0, lift: CEILING - own.height }
  }
  return ceilingPlace(item, room, pieces, room.middle)
}

// ---------- all of it ----------

// later: the items that hang or stand on something (see groups.jsx). Returns
// all pieces, and the items there was no place for.
const finish = (room, furniture, later) => {
  const pieces = [...furniture]
  const without = []
  const used = new Set()
  const put = (item, piece) => (piece ? pieces.push(piece) : without.push(item))
  const all = (type) => later.filter((item) => item.type === type)

  const windows = [...room.windows].sort((a, b) => b.width - a.width)
  all('curtain').forEach((item, i) => put(item, windows[i] && hangCurtain(item, windows[i], furniture)))

  for (const item of all('tablelamp')) put(item, standOn(item, pieces, used))
  for (const item of all('vase')) put(item, standOn(item, pieces, used))

  for (const item of all('mirror')) {
    const place = wallPlaces(item, room, pieces)[0]
    put(item, place && hang(item, place.side, place.along, place.lift))
  }

  // several pictures hang side by side over the sofa or the bed
  const pictures = all('picture')
  while (pictures.length) {
    let placed = false
    for (let count = Math.min(3, pictures.length); count > 0 && !placed; count--) {
      const wide = pictures.slice(0, count).reduce((most, item) => (item.width > most.width ? item : most))
      const place = wallPlaces(wide, room, pieces, count).find(({ host }) => count === 1 || host)
      if (!place) continue
      for (let i = 0; i < count; i++) {
        const item = pictures.shift()
        pieces.push(hang(item, place.side, place.along + (i - (count - 1) / 2) * (wide.width + 0.1), place.lift))
      }
      placed = true
    }
    if (!placed) without.push(...pictures.splice(0))
  }

  for (const item of all('switchboard')) put(item, hangSwitches(item, room, pieces))
  for (const item of [...all('ac'), ...all('clock'), ...all('tubelight'), ...all('walllight')]) {
    const place = wallPlaces(item, room, pieces)[0]
    put(item, place && hang(item, place.side, place.along, place.lift))
  }

  for (const item of all('pendant')) put(item, hangLamp(item, room, pieces))
  // one fan in the middle, two share the room
  const fans = all('fan')
  const [xs, ys] = [room.corners.map((c) => c.x), room.corners.map((c) => c.y)]
  const [w, h] = [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]
  fans.forEach((item, i) => {
    const share = fans.length > 1 ? (i + 0.5) / fans.length - 0.5 : 0
    put(item, ceilingPlace(item, room, pieces, { x: room.middle.x + (w >= h ? w * share : 0), y: room.middle.y + (w >= h ? 0 : h * share) }))
  })
  // the flat lights come last, around the fan
  const lights = all('ceilinglight')
  const spots = lightSpots(lights.length, room)
  lights.forEach((item, i) => put(item, hangLight(item, room, pieces, spots[i])))

  return { pieces, without }
}

export default finish
