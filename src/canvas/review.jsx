import { hitsWall, pieceCorners, overlap } from './clearance.jsx'
import { wallBands } from './wallSides.jsx'
import { pointOnWall } from './geometry.jsx'

// Approximate the quarter-circle swept by the door with 24 chords.
const swing = (door, wall) => {
  const hinge = pointOnWall(wall, door.offset - door.width / 2)
  const angle = Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x)
  return [hinge, ...Array.from({ length: 25 }, (_, i) => {
    const a = angle + (door.side || 1) * i * Math.PI / 48
    return { x: hinge.x + door.width * Math.cos(a), y: hinge.y + door.width * Math.sin(a) }
  })]
}

export function review({ walls, openings, furniture }) {
  const bands = wallBands(walls)
  const corners = furniture.map(pieceCorners)
  const doors = openings.filter(o => o.type === 'door').map(door => {
    const wall = walls.find(w => w.id === door.wallId)
    return wall && swing(door, wall)
  })
  const issues = []
  const label = i => (furniture[i].name || 'Item') + ' (#' + (i + 1) + ')'
  furniture.forEach((piece, i) => {
    if (hitsWall(piece, bands)) issues.push(label(i) + ' crosses a wall. Move it clear of the wall.')
    doors.forEach((arc, j) => {
      if (arc && overlap(corners[i], arc, 0.005))
        issues.push(label(i) + ' enters door ' + (j + 1) + '’s swing. Clear the opening arc.')
    })
    for (let j = 0; j < i; j++) {
      if (overlap(corners[i], corners[j], 0.005))
        issues.push(label(j) + ' overlaps ' + label(i) + '. Check whether they should be separated.')
    }
  })
  return issues
}
