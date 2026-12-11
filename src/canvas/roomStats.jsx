// Numbers about the room for the status bar: the floor area of the closed
// rooms in the plan.
//
// Walls are only lines with two ends, so "a room" has to be found: a closed
// room is a ring of walls where every corner joins exactly two walls. Such a
// ring is walked round once to get its corners in order, and the shoelace
// formula gives the area of the shape they enclose.
//
// Plans with a dividing wall (a corner with three walls) or an open end are
// not rings, so they are left out rather than guessed at.

const keyOf = (point) => `${point.x},${point.y}`

// area of a polygon from its corners in order (the shoelace formula)
const polygonArea = (corners) => {
  let twice = 0
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % corners.length]
    twice += a.x * b.y - b.x * a.y
  })
  return Math.abs(twice) / 2
}

// Returns { area, rooms }: the total floor area in square metres of the
// closed rooms, and how many there are. Both are 0 when nothing is closed.
export const floorArea = (walls) => {
  // every corner with the corners it is joined to
  const links = new Map()
  const points = new Map()
  const join = (a, b) => {
    if (!links.has(keyOf(a))) links.set(keyOf(a), [])
    links.get(keyOf(a)).push(keyOf(b))
    points.set(keyOf(a), a)
  }
  for (const wall of walls) {
    if (keyOf(wall.start) === keyOf(wall.end)) continue
    join(wall.start, wall.end)
    join(wall.end, wall.start)
  }

  let area = 0
  let rooms = 0
  const done = new Set()

  for (const first of links.keys()) {
    if (done.has(first)) continue

    // walk from corner to corner, never straight back, until we are home
    const ring = []
    let closed = true
    let previous = null
    let current = first
    do {
      done.add(current)
      ring.push(points.get(current))
      const next = links.get(current)
      if (next.length !== 2) {
        closed = false
        break
      }
      const step = next[0] === previous ? next[1] : next[0]
      previous = current
      current = step
    } while (current !== first && !done.has(current))

    if (closed && current === first && ring.length >= 3) {
      area += polygonArea(ring)
      rooms++
    }
  }

  return { area, rooms }
}
