// The basic shapes everything in the model maker is built from: boards,
// cushions, pillows, turned legs and bent bars.
//
// Real furniture has no knife-sharp edges. Every edge is slightly round and
// catches a thin line of light, and missing that is what makes 3D furniture
// look like a toy. So every shape here has rounded edges.
//
// All sizes are in metres. Every shape is made around its own middle, except
// the legs, which stand on y = 0.

import * as THREE from 'three'
import { lumps } from '../paint/noise.jsx'

// Grid lines across one side of a box: close together near both ends, where
// the edge is rounded, and `step` apart in between.
const gridLines = (length, round, step) => {
  const half = length / 2
  const r = Math.min(round, half * 0.98)
  const inner = half - r
  const count = Math.max(1, Math.round((inner * 2) / step))
  const middle = Array.from({ length: count + 1 }, (_, i) => -inner + (inner * 2 * i) / count)
  const edge = round > 0.012 ? [0, 0.32, 0.66] : [0]
  return [...edge.map((t) => -half + r * t), ...middle, ...edge.toReversed().map((t) => half - r * t)]
}

// The skin of a box as a net of points along the given grid lines. Points on
// the edges are shared by both sides, so the light runs smoothly around them.
const boxSkin = (xs, ys, zs) => {
  const points = []
  const index = []
  const known = new Map()
  const point = (i, j, k) => {
    const key = (i * 1000 + j) * 1000 + k
    if (!known.has(key)) {
      known.set(key, points.length / 3)
      points.push(xs[i], ys[j], zs[k])
    }
    return known.get(key)
  }
  // lays a net over one side; `at` turns the two running numbers into a point
  const side = (across, up, at) => {
    for (let a = 0; a < across - 1; a++) {
      for (let b = 0; b < up - 1; b++) {
        const [p, q, r, s] = [at(a, b), at(a + 1, b), at(a + 1, b + 1), at(a, b + 1)]
        index.push(p, q, r, p, r, s)
      }
    }
  }
  const [nx, ny, nz] = [xs.length, ys.length, zs.length]
  side(nx, ny, (a, b) => point(a, b, nz - 1)) // front
  side(nx, ny, (a, b) => point(nx - 1 - a, b, 0)) // back
  side(nz, ny, (a, b) => point(nx - 1, b, nz - 1 - a)) // right
  side(nz, ny, (a, b) => point(0, b, a)) // left
  side(nx, nz, (a, b) => point(a, ny - 1, nz - 1 - b)) // top
  side(nx, nz, (a, b) => point(a, 0, b)) // bottom

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setIndex(index)
  return geometry
}

// Moves every point of a shape. change gets the point itself (to move) and
// where it lies in the box, from -1 to 1 in each direction. If it returns a
// number, the surface is made that much darker there (1 is unchanged), which
// is used for the bottom of creases.
export const mould = (geometry, size, change) => {
  const position = geometry.attributes.position
  const shade = new Float32Array(position.count).fill(1)
  const point = new THREE.Vector3()
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    const dark = change(point, (point.x / size[0]) * 2, (point.y / size[1]) * 2, (point.z / size[2]) * 2)
    if (dark !== undefined) shade[i] = dark
    position.setXYZ(i, point.x, point.y, point.z)
  }
  geometry.setAttribute('shade', new THREE.BufferAttribute(shade, 1))
  return geometry
}

// Rounds the edges of a box: every point near an edge is pulled onto a ball
// of the given radius that sits inside the corner.
const roundEdges = (geometry, [w, h, d], radius) => {
  const r = Math.min(radius, w / 2, h / 2, d / 2)
  const inner = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r)
  const near = new THREE.Vector3()
  return mould(geometry, [w, h, d], (p) => {
    near.copy(p).clamp(inner.clone().negate(), inner)
    p.sub(near)
    const far = p.length()
    if (far > 0) p.multiplyScalar(r / far)
    p.add(near)
  })
}

// A plain box with rounded edges: boards, panels, frames, mattresses.
// step says how far apart the points on the flat sides are, one number or
// one for each direction; only shapes that will be bent afterwards need many.
export const board = (w, h, d, round = 0.004, step = 0.3) => {
  const r = Math.min(round, w / 2, h / 2, d / 2)
  const [sx, sy, sz] = [step].flat().length === 3 ? step : [step, step, step]
  return roundEdges(boxSkin(gridLines(w, r, sx), gridLines(h, r, sy), gridLines(d, r, sz)), [w, h, d], r)
}

// A stuffed cushion: a rounded box whose sides bulge out, with a slightly
// uneven surface, as if people have been sitting on it.
//   top, front, side  how far each side bulges, in metres
//   uneven            how deep the dents are
export const cushion = (w, h, d, { round = 0.045, top = 0.03, front = 0.012, side = 0.008, uneven = 0.005, seed = 1 } = {}) => {
  const box = board(w, h, d, round, 0.058)
  // strongest in the middle of a side and nothing at its edges
  const belly = (a, b) => Math.max(0, 1 - a ** 4) * Math.max(0, 1 - b ** 4)
  return mould(box, [w, h, d], (p, a, b, c) => {
    const { x, y, z } = p
    p.y += Math.sign(b) * belly(a, c) * (b > 0 ? top : top * 0.3) * Math.min(1, Math.abs(b) ** 3)
    p.z += Math.sign(c) * belly(a, b) * front * Math.min(1, Math.abs(c) ** 3)
    p.x += Math.sign(a) * belly(b, c) * side * Math.min(1, Math.abs(a) ** 3)
    const dent = lumps(x * 7 + seed, y * 7, z * 7, seed) * 0.7 + lumps(x * 17, y * 17, z * 17 + seed, seed) * 0.3
    p.y += dent * uneven
    p.z += dent * uneven * 0.6
  })
}

// A throw pillow: two sheets sewn together at the edge and stuffed. The
// stuffing pulls the middle of each edge inwards, so the corners stick out.
export const pillow = (w, h, thick, seed = 1) => {
  const lines = (n) => Array.from({ length: n + 1 }, (_, i) => Math.sin(((i / n) * 2 - 1) * (Math.PI / 2)))
  return mould(boxSkin(lines(22), lines(22), [-1, 1]), [2, 2, 2], (p, u, v, side) => {
    const plump = Math.max(0, (1 - u * u) * (1 - v * v)) ** 0.36
    const wrinkle = lumps(u * 3 + seed, v * 3, side, seed) * 0.09 * plump
    p.x = (w / 2) * u * (1 - 0.07 * Math.cos((v * Math.PI) / 2) * u * u)
    p.y = (h / 2) * v * (1 - 0.07 * Math.cos((u * Math.PI) / 2) * v * v)
    p.z = side * ((thick / 2) * (plump + wrinkle) + 0.002)
    return 0.72 + 0.28 * Math.min(1, plump * 1.6)
  })
}

// A panel with deep buttons in a diamond pattern on its front (+z), like a
// Chesterfield sofa or a classic headboard. Returns the panel and the places
// of the buttons.
export const tufted = (w, h, d, { across = 0.17, down = 0.15, deep = 0.028, round = 0.03 } = {}) => {
  // a whole number of diamonds, so the pattern ends the same way on both sides
  const sx = w / Math.max(2, Math.round(w / across))
  const sy = h / Math.max(1, Math.round(h / down))
  const panel = board(w, h, d, round, 0.02)
  const buttons = []
  for (let row = 0, y = -h / 2 + sy / 2; y < h / 2 - 0.03; row++, y += sy / 2) {
    for (let x = -w / 2 + (row % 2 ? sx : sx / 2); x < w / 2 - 0.03; x += sx) buttons.push([x, y, d / 2 - deep * 0.55])
  }
  const geometry = mould(panel, [w, h, d], (p, a, b, c) => {
    if (c < 0.5) return 1
    // turned coordinates, in which the diamonds become upright squares
    const u = (p.x + w / 2 - sx / 2) / sx
    const v = (p.y + h / 2 - sy / 2) / sy
    const hill = Math.abs(Math.sin((u + v) * Math.PI) * Math.sin((u - v) * Math.PI)) ** 0.42
    const edge = Math.min(1, (1 - Math.abs(a)) * (w / 2) * 22) * Math.min(1, (1 - Math.abs(b)) * (h / 2) * 22)
    p.z += (hill - 0.8) * deep * edge
    return 1 - (1 - hill) * 0.42 * edge
  })
  return { geometry, buttons }
}

// A panel of upright padded rolls, the "channel" look of modern headboards
export const channels = (w, h, d, count, round = 0.03) => {
  const panel = board(w, h, d, round, w / count / 9)
  return mould(panel, [w, h, d], (p, a, b, c) => {
    const roll = Math.abs(Math.sin(((a + 1) / 2) * count * Math.PI)) ** 0.5
    if (c > 0.2) p.z -= (1 - roll) * Math.min(d * 0.5, 0.035)
    if (b > 0.8) p.y -= (1 - roll) * 0.012
    return c > 0.2 || b > 0.8 ? 0.55 + roll * 0.45 : 1
  })
}

// A shape turned on a lathe: profile is a list of [radius, height], from the
// bottom up. Legs, lamp bases, vases, pots and round table tops.
export const turned = (profile, sides = 28) => {
  const points = profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.00002), y))
  const geometry = new THREE.LatheGeometry(points, sides)
  geometry.normalizeNormals() // Three.js leaves out those of the last ring
  // LatheGeometry stretches the pattern once around the shape. Here it is
  // measured in metres instead, with the wood grain running up the leg.
  const widest = Math.max(...profile.map(([r]) => r))
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getY(i), uv.getX(i) * widest * Math.PI * 2)
  return geometry
}

// Rounds off the corners of a lathe profile, so that turned shapes get the
// same soft edges as boards. Every inner corner becomes a small curve.
export const softProfile = (corners, round = 0.004) => {
  const out = [corners[0]]
  for (let i = 1; i < corners.length - 1; i++) {
    const [before, here, after] = [corners[i - 1], corners[i], corners[i + 1]]
    const towards = (to) => {
      const length = Math.hypot(to[0] - here[0], to[1] - here[1])
      const t = Math.min(0.45, round / (length || 1))
      return [here[0] + (to[0] - here[0]) * t, here[1] + (to[1] - here[1]) * t]
    }
    const [from, to] = [towards(before), towards(after)]
    for (const t of [0, 0.33, 0.67, 1]) {
      const k = 1 - t
      out.push([k * k * from[0] + 2 * k * t * here[0] + t * t * to[0], k * k * from[1] + 2 * k * t * here[1] + t * t * to[1]])
    }
  }
  out.push(corners.at(-1))
  return out
}

// A smooth line through a few points of a lathe profile, for pots, vases and
// lamp shades that have no corners at all
export const roundProfile = (points, steps = 26) => {
  const line = new THREE.CatmullRomCurve3(points.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal')
  return line.getPoints(steps).map((p) => [Math.max(0, p.x), p.y])
}

// The pattern of a turned shape runs around it, and on its flat ends that
// looks like the slices of a cake. Cloth and boards lie straight across a
// round seat, so the triangles there get a place of their own in the pattern.
const flatEnds = (geometry) => {
  const { index } = geometry
  const { position, normal, uv } = geometry.attributes
  const all = { position: [...position.array], normal: [...normal.array], uv: [...uv.array] }
  const copies = new Map()
  const copy = (i) => {
    if (!copies.has(i)) {
      copies.set(i, all.uv.length / 2)
      all.position.push(position.getX(i), position.getY(i), position.getZ(i))
      all.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i))
      all.uv.push(position.getX(i), position.getZ(i))
    }
    return copies.get(i)
  }
  const order = []
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    const flat = corners.reduce((sum, corner) => sum + Math.abs(normal.getY(corner)), 0) / 3 > 0.75
    order.push(...(flat ? corners.map(copy) : corners))
  }
  const done = new THREE.BufferGeometry()
  done.setAttribute('position', new THREE.Float32BufferAttribute(all.position, 3))
  done.setAttribute('normal', new THREE.Float32BufferAttribute(all.normal, 3))
  done.setAttribute('uv', new THREE.Float32BufferAttribute(all.uv, 2))
  done.setIndex(order)
  geometry.dispose()
  return done
}

// A solid round disc or column, standing on y = 0
export const disc = (radius, height, round = 0.004, sides = 48) =>
  flatEnds(turned(softProfile([[0, 0], [radius, 0], [radius, height], [0, height]], round), sides))

// A small ball around its own middle, like a light bulb
export const ball = (radius, sides = 14) =>
  turned(Array.from({ length: 9 }, (_, i) => [Math.sin((i / 8) * Math.PI) * radius, -Math.cos((i / 8) * Math.PI) * radius]), sides)

// A round leg, thicker at the top than at the foot
export const taperedLeg = (height, top, foot) =>
  turned(softProfile([[0, 0], [foot, 0], [top, height], [0, height]], 0.004), 20)

// A classic turned leg with rings, a ball and a vase shape
export const fancyLeg = (height, r) =>
  turned(
    [
      [0, 0], [0.45, 0], [0.5, 0.015], [0.5, 0.05], [0.36, 0.07], [0.36, 0.09], [0.62, 0.13], [0.66, 0.17], [0.55, 0.21],
      [0.42, 0.23], [0.42, 0.25], [0.5, 0.26], [0.5, 0.28], [0.44, 0.3], [0.56, 0.42], [0.72, 0.55], [0.82, 0.66],
      [0.78, 0.72], [0.56, 0.755], [0.56, 0.775], [0.8, 0.79], [0.84, 0.81], [0.8, 0.83], [0.66, 0.845], [0.66, 0.86],
      [1, 0.88], [1, 1], [0, 1],
    ].map(([x, y]) => [x * r, y * height]),
    24
  )

// A bar that follows a line through the given points: bent wooden arms,
// curved chair legs, metal tubes, lamp poles.
//   w, t    its width (along `side`) and thickness; [start, end] tapers it
//   side    the direction its width points in
//   round   true for a tube, otherwise a bar with softened corners
//   closed  the last point joins the first, for hoops and frames
export const bar = (points, w, t = w, { side = [1, 0, 0], round = false, closed = false, steps = 0, soft = 0.3 } = {}) => {
  const line = points.map((p) => new THREE.Vector3(...p))
  const curve =
    line.length === 2 ? new THREE.LineCurve3(...line) : new THREE.CatmullRomCurve3(line, closed, 'centripetal')
  const count = steps || (line.length === 2 ? 1 : Math.max(12, line.length * 6))
  const at = (value, s) => (Array.isArray(value) ? value[0] + (value[1] - value[0]) * s : value)

  // the outline of the bar when it is sawn through, 2 units wide and high
  const outline = []
  // a sewing cord needs far fewer corners than a table leg to look round
  const sides = Math.max(at(w, 0), at(t, 0)) < 0.013 ? 6 : round ? 14 : 16
  for (let i = 0; i < sides; i++) {
    const angle = ((i + 0.5) / sides) * Math.PI * 2
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    // a "squircle": between a circle (power 1) and a square (power near 0)
    const power = round ? 1 : soft
    outline.push([Math.sign(c) * Math.abs(c) ** power, Math.sign(s) * Math.abs(s) ** power])
  }

  const positions = []
  const uvs = []
  const index = []
  const across = new THREE.Vector3()
  let started = false
  const length = curve.getLength()
  // Rounded ends: the outline is repeated a little smaller just before the
  // end and closed with a point in the middle.
  const rings = []
  if (!closed) rings.push([0, 0, 0], [0, 0.72, 0], [0, 1, 1])
  for (let i = closed ? 0 : 1; i <= (closed ? count : count - 1); i++) rings.push([i / count, 1, 0])
  if (!closed) rings.push([1, 1, -1], [1, 0.72, 0], [1, 0, 0])

  for (const [s, scale, push] of rings) {
    const centre = curve.getPointAt(Math.min(1, s))
    const ahead = curve.getTangentAt(Math.min(1, s))
    // A round tube keeps its turn from one ring to the next. Starting anew
    // each time would wring it where it runs along `side`.
    if (!round || !started) {
      across.set(...side)
      // a bar cannot be wide in the direction it runs in
      if (Math.abs(across.dot(ahead)) > 0.98) across.set(ahead.y, ahead.z, ahead.x)
      started = true
    }
    across.addScaledVector(ahead, -across.dot(ahead)).normalize()
    const up = new THREE.Vector3().crossVectors(ahead, across)
    const [halfW, halfT] = [at(w, s) / 2, at(t, s) / 2]
    centre.addScaledVector(ahead, push * Math.min(halfW, halfT) * 0.3)
    outline.forEach(([a, b], i) => {
      const p = centre.clone().addScaledVector(across, a * halfW * scale).addScaledVector(up, b * halfT * scale)
      positions.push(p.x, p.y, p.z)
      uvs.push(s * length, (i / sides) * (halfW + halfT) * 4)
    })
  }
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < sides; i++) {
      const [a, b] = [r * sides + i, r * sides + ((i + 1) % sides)]
      index.push(a, b, a + sides, b, b + sides, a + sides)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

export const tube = (points, thick, options = {}) => bar(points, thick, thick, { round: true, ...options })

// The cord sewn along the edge of a cushion ("piping"), a rounded rectangle
// w by d lying flat
export const piping = (w, d, round, thick = 0.008) => {
  const points = []
  const [x, z] = [w / 2 - round, d / 2 - round]
  for (const [sx, sz, from] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) {
    for (const turn of [0, 45, 90]) {
      const angle = ((from + turn) * Math.PI) / 180
      points.push([sx * x + Math.cos(angle) * round, 0, sz * z + Math.sin(angle) * round])
    }
  }
  return bar(points, thick, thick, { side: [0, 1, 0], round: true, closed: true, steps: 44 })
}

// The same for a round cushion, a circle or an oval
export const hoop = (w, d, thick = 0.008) => {
  const points = Array.from({ length: 24 }, (_, i) => [(Math.cos((i * Math.PI) / 12) * w) / 2, 0, (Math.sin((i * Math.PI) / 12) * d) / 2])
  return bar(points, thick, thick, { side: [0, 1, 0], round: true, closed: true, steps: 48 })
}

// The outline of a table top, as a list of [x, z] around the edge.
// corner is the radius of the rounded corners of a rectangle.
export const outline = (shape, w, d, corner = 0.02) => {
  if (shape === 'round' || shape === 'oval') {
    return Array.from({ length: 56 }, (_, i) => {
      const angle = (i / 56) * Math.PI * 2
      return [(Math.cos(angle) * w) / 2, (Math.sin(angle) * d) / 2]
    })
  }
  const r = Math.min(corner, w / 2, d / 2)
  const points = []
  for (const [sx, sz, from] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) {
    for (let i = 0; i <= 6; i++) {
      const angle = ((from + i * 15) * Math.PI) / 180
      points.push([sx * (w / 2 - r) + Math.cos(angle) * r, sz * (d / 2 - r) + Math.sin(angle) * r])
    }
  }
  return points
}

// A flat plate of any outline with softly rounded edges, standing on y = 0
export const slab = (edge, thick, round = 0.006) => {
  const r = Math.min(round, thick / 2)
  // from the middle of the bottom, around the edge, to the middle of the top:
  // [height, how far inside the outline]
  const rings = [[0, r], [r * 0.3, r * 0.3], [r, 0], [thick - r, 0], [thick - r * 0.3, r * 0.3], [thick, r]]
  const points = [0, 0, 0]
  for (const [y, inside] of rings) {
    for (const [x, z] of edge) {
      const k = 1 - inside / Math.hypot(x, z)
      points.push(x * k, y, z * k)
    }
  }
  points.push(0, thick, 0)
  const n = edge.length
  const index = []
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n
    index.push(0, 1 + i, 1 + next)
    for (let k = 0; k < rings.length - 1; k++) {
      const [a, b] = [1 + k * n + i, 1 + k * n + next]
      index.push(a, a + n, b, b, a + n, b + n)
    }
    const last = 1 + (rings.length - 1) * n
    index.push(last + i, last + n, last + next)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  geometry.setIndex(index)
  return geometry
}

// Bends a shape around an upright axis: its left and right end move forward
// (+z) as if it was wrapped around a drum of the given radius. Used for tub
// chairs, curved sofas and curved chair backs.
export const bend = (geometry, radius) => {
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    const angle = position.getX(i) / radius
    const far = radius + position.getZ(i) * -1
    position.setX(i, Math.sin(angle) * far)
    position.setZ(i, radius - Math.cos(angle) * far)
  }
  return geometry
}
