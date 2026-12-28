// Patterns that belong to one single piece: rugs, and the pictures in frames.
//
// Unlike wood or cloth they cannot be repeated or tinted, so they are painted
// in their own colours, at the size of the piece. Like the patterns in
// patterns.jsx they are plain numbers; materials are made of them in
// maker/paintedMaterials.jsx.

import { clouds, random } from './noise.jsx'
import { colorsOf } from './pixels.jsx'

// '#8a5a33' -> [0.54, 0.35, 0.2]
const rgb = (color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16) / 255)
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const wave = (x) => Math.abs((((x % 1) + 1) % 1) * 2 - 1) // goes 1, 0, 1, 0... in straight lines

// Each pattern gets the rug's size w and d and its colours a b c, and returns
// a function that answers "what colour is the knot at (x, y)?", in metres
// from the middle. What is the same for all knots is worked out before.
const rugs = {
  plain: (w, d, [a]) => () => a,
  shaggy: (w, d, [a]) => () => a,
  jute: (w, d, [a]) => (x, y) => mix(a, [0.3, 0.22, 0.12], 0.32 * wave(Math.hypot(x, y) / 0.045) ** 3),
  border: (w, d, [a, b]) => (x, y) => {
    const edge = Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(y))
    return edge < 0.035 || (edge > 0.1 && edge < 0.118) ? b : a
  },
  stripes: (w, d, [a, b, c]) => (x) => {
    const band = (((x / 0.42) % 1) + 1) % 1
    return band < 0.36 ? a : band < 0.42 ? c : band < 0.78 ? b : band < 0.84 ? c : a
  },
  checker: (w, d, [a, b]) => (x, y) => ((Math.floor(x / 0.24) + Math.floor(y / 0.24)) % 2 ? a : b),
  // the thin dark diamonds of a Moroccan rug, not quite straight
  diamonds: (w, d, [a, b]) => (x, y) => {
    const u = x / 0.46 + Math.sin(y * 9) * 0.02
    const v = y / 0.62 + Math.sin(x * 11) * 0.02
    return Math.min(wave(u + v), wave(u - v)) < 0.085 ? b : a
  },
  // zigzag bands, like a kilim
  kilim: (w, d, [a, b, c]) => {
    const bands = [a, a, b, c, c, b, a, b]
    return (x, y) => {
      const step = (x + wave(y / 0.22) * 0.09) / 0.3
      return bands[((Math.floor(step * 4) % 8) + 8) % 8]
    }
  },
  // A Persian carpet: a star shaped medallion in a field of small flowers,
  // inside three borders. It is the same in all four quarters.
  persian: (w, d, [a, b, c]) => {
    const dark = mix(a, [0.08, 0.07, 0.1], 0.6)
    const [petal, ground, stem] = [mix(c, dark, 0.4), mix(c, dark, 0.45), mix(a, b, 0.4)]
    return (x, y) => {
      const [px, py] = [Math.abs(x), Math.abs(y)]
      const edge = Math.min(w / 2 - px, d / 2 - py)
      const along = w / 2 - px < d / 2 - py ? py : px
      if (edge < 0.022) return dark
      if (edge < 0.045) return wave(along / 0.05) > 0.5 ? b : c
      if (edge < 0.055) return dark
      if (edge < 0.175) {
        // the wide border: flowers linked by a wavy stem
        const [u, v] = [((((along / 0.17) % 1) + 1) % 1) - 0.5, (edge - 0.115) / 0.17]
        const flower = Math.hypot(u, v) - 0.17 - 0.06 * Math.cos(Math.atan2(v, u) * 6)
        if (flower < -0.13) return c
        if (flower < 0) return b
        return Math.abs(v - Math.sin(u * Math.PI * 2) * 0.24) < 0.035 ? b : ground
      }
      if (edge < 0.185) return dark
      if (edge < 0.205) return wave(along / 0.05) > 0.5 ? c : b
      if (edge < 0.213) return dark
      // the medallion
      const angle = Math.atan2(py / d, px / w)
      const far = Math.hypot(px / w, py / d) * (1 + 0.1 * Math.cos(angle * 16))
      if (far < 0.045) return b
      if (far < 0.08) return a
      if (far < 0.13) return wave(far * 60) > 0.5 ? c : b
      if (far < 0.19) return Math.cos(angle * 24) > 0.2 ? petal : b
      if (far < 0.2) return dark
      if (far < 0.225) return b
      // corner pieces repeat the medallion
      const corner = Math.hypot((w / 2 - 0.2 - px) / w, (d / 2 - 0.2 - py) / d) * (1 + 0.08 * Math.cos(Math.atan2(d / 2 - py, w / 2 - px) * 14))
      if (corner < 0.17) return corner > 0.155 ? b : corner < 0.06 ? b : wave(corner * 40) > 0.62 ? b : petal
      // the field: rows of small flowers
      const row = Math.floor(py / 0.085)
      const [u, v] = [((((px / 0.11 + (row % 2) * 0.5) % 1) + 1) % 1) - 0.5, ((((py / 0.085) % 1) + 1) % 1) - 0.5]
      const bud = Math.hypot(u, v) - 0.16 - 0.07 * Math.cos(Math.atan2(v, u) * 5)
      if (bud < -0.13) return c
      if (bud < 0) return b
      return Math.abs(u + v * 0.6) < 0.035 ? stem : a
    }
  },
}

// width and depth in metres, colors as '#rrggbb'
export const rug = ({ pattern, width, depth, colors }) => {
  const [w, h] = [width, depth].map((metres) => Math.min(768, Math.round(metres * 300)))
  const knot = (rugs[pattern] || rugs.plain)(width, depth, colors.map(rgb))
  const worn = clouds(w, h, 5, 5, 4, 7)
  const next = random(2)
  const painted = colorsOf(w, h, (p, x, y, pixel) => {
    const at = knot((x / w - 0.5) * width, (y / h - 0.5) * depth)
    // hand spun wool is never dyed evenly
    const shade = 0.88 + (worn[p] - 0.5) * 0.24 + (next() - 0.5) * 0.12
    for (let i = 0; i < 3; i++) pixel[i] = at[i] * shade
  })
  return { width: w, height: h, colors: painted }
}

const PICTURE = 256 // pixels each way

// Pictures: hills in the evening light, or a few large calm shapes. seed
// makes every picture a little different.
const pictures = {
  hills: ([sky, land], seed) => {
    const n = PICTURE
    const ridges = [0, 1, 2, 3].map((i) => clouds(n, 1, 3 + i, 1, 4, seed + i))
    const light = mix(sky, [1, 0.96, 0.86], 0.72)
    const covered = (i, x, v) => {
      for (let k = i - 1; k >= 0; k--) if (v < 0.1 + k * 0.13 + ridges[k][x] * 0.22) return true
      return false
    }
    return (x, y) => {
      const v = 1 - y / n
      for (let i = 3; i >= 0; i--) {
        const top = 0.1 + i * 0.13 + ridges[i][x] * 0.22
        if (v < top && !covered(i, x, v)) return mix(land, light, i * 0.24)
      }
      if (Math.hypot(x / n - 0.66, v - 0.76) < 0.085) return [0.95, 0.72, 0.42] // the sun
      return mix(light, sky, Math.max(0, v - 0.45) * 0.9)
    }
  },
  shapes: ([a, b], seed) => {
    const n = PICTURE
    const next = random(seed)
    const paper = [0.94, 0.91, 0.85]
    const inks = [a, b, mix(a, paper, 0.5), mix(b, paper, 0.4), [0.16, 0.16, 0.17]]
    const spots = inks.map((color) => ({ x: 0.2 + next() * 0.6, y: 0.2 + next() * 0.6, rx: 0.12 + next() * 0.2, ry: 0.1 + next() * 0.24, color }))
    return (x, y) => spots.find((s) => ((x / n - s.x) / s.rx) ** 2 + ((y / n - s.y) / s.ry) ** 2 < 1)?.color || paper
  },
}

export const art = ({ kind, colors, seed }) => {
  const n = PICTURE
  const color = (pictures[kind] || pictures.hills)(colors.map(rgb), seed)
  // the rows of a texture start at the bottom
  const painted = colorsOf(n, n, (p, x, y, pixel) => {
    const at = color(x, n - 1 - y)
    for (let i = 0; i < 3; i++) pixel[i] = at[i]
  })
  return { width: n, height: n, colors: painted }
}
