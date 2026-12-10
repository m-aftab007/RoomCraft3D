// Small maths helpers for the room animation on the landing page
// (RoomDrawing.jsx).
//
// Isometric view: a point on the floor plan (x, y in metres) and a height
// (z in metres) are turned into a point on the screen. Moving along x goes
// down-right on screen, moving along y goes down-left, and z goes straight
// up. 0.866 and 0.5 are cos 30° and sin 30°, the classic isometric angles.

export const SCALE = 44 // pixels per metre
const ORIGIN_X = 300 // where the plan's (0, 0) lands on screen
const ORIGIN_Y = 250

export const iso = (x, y, z = 0) => [
  ORIGIN_X + (x - y) * 0.866 * SCALE,
  ORIGIN_Y + (x + y) * 0.5 * SCALE - z * SCALE,
]

// [[x, y, z], ...] -> "sx,sy sx,sy ..." for an SVG polygon or polyline
export const toPoints = (list) =>
  list
    .map(([x, y, z]) =>
      iso(x, y, z)
        .map((n) => n.toFixed(1))
        .join(','),
    )
    .join(' ')

// is the point (px, py) inside the floor outline? (ray casting)
const inside = (px, py, floor) => {
  let hit = false
  for (let i = 0, j = floor.length - 1; i < floor.length; j = i++) {
    const [xi, yi] = floor[i]
    const [xj, yj] = floor[j]
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

// One wall per side of the floor outline, with what the drawing needs:
// its length, direction, outward normal, and whether it is a back wall.
// Back walls face away from the viewer and are drawn full height; front
// walls are kept low so they do not hide the room (like a dollhouse).
export const wallsOf = (floor) =>
  floor.map((a, i) => {
    const b = floor[(i + 1) % floor.length]
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const length = Math.hypot(dx, dy)
    let nx = dy / length
    let ny = -dx / length
    const mx = (a[0] + b[0]) / 2
    const my = (a[1] + b[1]) / 2
    // the normal must point out of the room
    if (inside(mx + nx * 0.05, my + ny * 0.05, floor)) {
      nx = -nx
      ny = -ny
    }
    return {
      a,
      b,
      length,
      ux: dx / length,
      uy: dy / length,
      nx,
      ny,
      mid: [mx, my],
      back: nx + ny < 0,
      alongX: Math.abs(dx) > Math.abs(dy),
    }
  })

// a colour made darker by `amount` (0 = same, 1 = black), for box sides
export const shade = (hex, amount) => {
  const n = parseInt(hex.slice(1), 16)
  const f = 1 - amount
  const r = Math.round(((n >> 16) & 255) * f)
  const g = Math.round(((n >> 8) & 255) * f)
  const b = Math.round((n & 255) * f)
  return `rgb(${r},${g},${b})`
}

// timing helpers: how far (0 to 1) a step is at time t, and easing curves
export const progress = (t, start, duration) => Math.min(1, Math.max(0, (t - start) / duration))
export const easeOut = (p) => 1 - (1 - p) ** 3
export const easeInOut = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2)
// overshoots a little and settles, for things that pop in
export const easeOutBack = (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2
