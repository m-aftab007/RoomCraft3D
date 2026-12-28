import { footprints, pieceCorners, hitsWall, overlap } from './clearance.jsx'
import { wallBands } from './wallSides.jsx'
import { pointOnWall } from './geometry.jsx'
import { floorArea } from './roomStats.jsx'
import { inches, formatLength } from '../lib/units.jsx'
// Approximate the quarter-circle swept by the door with 24 chords.
const swing = (door, wall) => {
  const hinge = pointOnWall(wall, door.offset - door.width / 2)
  const angle = Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x)
  return [hinge, ...Array.from({ length: 25 }, (_, i) => {
    const a = angle + (door.side || 1) * i * Math.PI / 48
    return { x: hinge.x + door.width * Math.cos(a), y: hinge.y + door.width * Math.sin(a) }
  })]
}



// These are design preferences, not building regulations.
const radius = inches(15)
const step = 0.1
const isObstacle = p => !(p.height < 0.05) && p.itemId !== 'rug' && p.itemId !== 'made-rug' && !(p.lift > 0)
const touch = (a, b) => a.some(x => b.some(y => overlap(x, y, 0.005)))
const label = p => (p.name || 'Item') + ' (#' + p.number + ')'

function inside({ x, y }, walls) {
  let result = false
  for (const { start: a, end: b } of walls) {
    if ((a.y > y) !== (b.y > y) && x < a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y)) result = !result
  }
  return result
}

function wallDistance(p, { start: a, end: b }) {
  const x = b.x - a.x, y = b.y - a.y
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / (x*x + y*y)))
  return Math.hypot(p.x - a.x - t*x, p.y - a.y - t*y)
}

// Transform a sample into the item's local coordinates for rotated rectangles.
function distanceTo(piece) {
  const angle = piece.rotation * Math.PI / 180
  const c = Math.cos(angle), s = Math.sin(angle)
  return p => {
    const x = p.x - piece.x, y = p.y - piece.y
    return Math.hypot(Math.max(0, Math.abs(x*c + y*s) - piece.width/2),
      Math.max(0, Math.abs(y*c - x*s) - piece.depth/2))
  }
}

function walk(walls, pieces, doors) {
  const xs = walls.map(w => w.start.x).concat(walls.map(w => w.end.x))
  const ys = walls.map(w => w.start.y).concat(walls.map(w => w.end.y))
  const left = Math.min(...xs), top = Math.min(...ys)
  const cols = Math.ceil((Math.max(...xs) - left) / step)
  const rows = Math.ceil((Math.max(...ys) - top) / step)
  const size = cols * rows
  if (!size || size * (walls.length + pieces.length + doors.length) > 2000000) return null
  const distances = pieces.map(distanceTo)
  const cells = new Array(size)
  let total = 0, used = 0, clear = 0
  for (let i = 0; i < size; i++) {
    const p = { x: left + (i % cols + 0.5)*step, y: top + (Math.floor(i / cols) + 0.5)*step }
    if (!inside(p, walls)) continue
    total++
    let gap = Infinity
    for (const distance of distances) gap = Math.min(gap, distance(p))
    if (gap === 0) used++
    if (gap < radius || walls.some(w => wallDistance(p,w) < radius)) continue
    cells[i] = p
    clear++
  }
  if (!total) return null

  // Flood fill from the inside of each usable doorway. Keep the perimeter
  // closed so a path cannot take a shortcut outside the room.
  const queue = [], seen = new Uint8Array(size)
  function visit(i) {
    if (cells[i] && !seen[i]) {
      seen[i] = 1
      queue.push(i)
    }
  }
  const blocked = []
  doors.forEach(({ door, wall }, j) => {
    const center = pointOnWall(wall, door.offset)
    let found = false
    if (door.width >= 2*radius) cells.forEach((p,i) => {
      if (Math.hypot(p.x-center.x,p.y-center.y) <= radius + 1.5*step) {
        found = true
        visit(i)
      }
    })
    if (!found) blocked.push(j+1)
  })
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k]
    if (i % cols) visit(i-1)
    if (i % cols !== cols-1) visit(i+1)
    visit(i-cols)
    visit(i+cols)
  }
  const inaccessible = queue.length ? pieces.filter((_,j) =>
    !queue.some(i => distances[j](cells[i]) < radius + 2*step)) : []
  return { occupied: Math.round(100*used/total), reachable: doors.length && clear ? Math.round(100*queue.length/clear) : null,
    blocked, inaccessible, clear }
}

// Minimum-distance search over one-item moves, nearest first. A candidate must
// clear every footprint, room boundary and swing, not just the first conflict.
function suggest(piece, pieces, walls, bands, doors) {
  const obstacles = pieces.filter(p => p !== piece).flatMap(footprints).concat(doors.map(d => d.arc))
  const moves = []
  for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) {
    if (x || y) moves.push({ x, y, cost: x*x + y*y })
  }
  moves.sort((a,b) => a.cost - b.cost)
  for (const {x,y} of moves) {
    const candidate = { ...piece, x: piece.x + inches(x*6), y: piece.y + inches(y*6) }
    const corners = pieceCorners(candidate)
    if (!corners.every(p => inside(p,walls) || walls.some(w => wallDistance(p,w)<0.001))) continue
    if (hitsWall(candidate,bands) || touch(footprints(candidate),obstacles)) continue
    const delta = (n,minus,plus) => n && formatLength(inches(Math.abs(n)*6)) + ' ' + (n < 0 ? minus : plus)
    return 'In 2D, try moving ' + label(piece) + ' ' + [delta(x,'left','right'),delta(y,'up','down')].filter(Boolean).join(' and ') + '.'
  }
}

export function analyze({walls, openings, furniture}) {
  const pieces = furniture.map((p,i) => ({ ...p, number: i+1 })).filter(isObstacle)
  const bands = wallBands(walls)
  const doors = openings.filter(o => o.type === 'door').flatMap(door => {
    const wall = walls.find(w => w.id === door.wallId)
    return wall ? [{door, wall, arc: swing(door,wall)}] : []
  })
  const { rooms, area } = floorArea(walls)
  const ends = walls.flatMap(w => [w.start,w.end]).map(p => p.x + ',' + p.y)
  const closed = rooms === 1 && area > 0 && ends.every(k => ends.filter(a => a === k).length === 2)
  const issues = []
  const add = (title, advice, penalty, piece) => issues.push({title,advice,penalty,piece})
  const shapes = pieces.map(footprints)
  pieces.forEach((piece,i) => {
    if (hitsWall(piece,bands)) add(label(piece)+' crosses a wall','Move the footprint clear of the wall.',20,piece)
    else if (closed && !inside(piece,walls)) add(label(piece)+' is outside','Move it inside the room.',20,piece)
    doors.forEach(({arc},j) => {
      if (touch(shapes[i],[arc])) add(label(piece)+' blocks door '+(j+1),'Keep the opening arc clear.',25,piece)
    })
    for (let j=0;j<i;j++) if (touch(shapes[i],shapes[j]))
      add(label(piece)+' overlaps '+label(pieces[j]),'Separate the two footprints.',15,piece)
  })
  const stats = closed && pieces.length ? walk(walls,pieces,doors) : null
  if (stats) {
    for (const n of stats.blocked) add('Door '+n+' has limited clearance','Check the opening width and leave space just inside.',10)
    if (!stats.clear) add('No clear walking space','Remove a large item or widen the gap between pieces.',15)
    else if (stats.reachable !== null && stats.reachable < 90 && stats.reachable > 0)
      add('Walking space is divided','Widen the narrowest route between furniture groups.',10)
    for (const p of stats.inaccessible) add(label(p)+' is hard to reach','Leave a clear route from a door to at least one side.',10)
    if (stats.occupied > 60) add('Dense furnishing','Try a smaller footprint for '+label([...pieces].sort((a,b)=>b.width*b.depth-a.width*a.depth)[0])+'.',5)
  }
  issues.sort((a,b)=>b.penalty-a.penalty)
  const target = issues.find(i => i.piece)?.piece
  const move = target && stats ? suggest(target,pieces,walls,bands,doors) : null
  const score = stats && doors.length ? Math.max(0,100-issues.reduce((sum,i)=>sum+i.penalty,0)) : null
  const note = !pieces.length ? 'Add floor furniture to begin.' : !closed ? 'Full review needs one closed room without partitions.' :
    !stats ? 'Room is outside the supported sampling range.' : !doors.length ? 'Add a door to assess access and score this layout.' : ''
  return {score, note, move, issues, occupied: stats?.occupied, reachable: stats?.reachable}
}
