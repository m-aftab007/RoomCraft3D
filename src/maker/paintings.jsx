// Patterns that belong to one single piece: rugs, and the pictures in frames.
//
// Unlike wood or cloth they cannot be repeated or tinted, so they are painted
// in their own colours, at the size of the piece.

import * as THREE from 'three'
import texture, { colorMap } from './textures.jsx'
import { clouds, random } from './noise.jsx'

const rgb = (color) => new THREE.Color(color).convertLinearToSRGB().toArray()
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const wave = (x) => Math.abs((((x % 1) + 1) % 1) * 2 - 1) // goes 1, 0, 1, 0... in straight lines

// Each pattern answers "what colour is the knot at (x, y)?". x and y are in
// metres from the middle of the rug, w and d its size, a b c its colours.
const rugs = {
  plain: (x, y, w, d, [a]) => a,
  shaggy: (x, y, w, d, [a]) => a,
  jute: (x, y, w, d, [a]) => mix(a, [0.3, 0.22, 0.12], 0.32 * wave(Math.hypot(x, y) / 0.045) ** 3),
  border: (x, y, w, d, [a, b]) => {
    const edge = Math.min(w / 2 - Math.abs(x), d / 2 - Math.abs(y))
    return edge < 0.035 || (edge > 0.1 && edge < 0.118) ? b : a
  },
  stripes: (x, y, w, d, [a, b, c]) => {
    const band = (((x / 0.42) % 1) + 1) % 1
    return band < 0.36 ? a : band < 0.42 ? c : band < 0.78 ? b : band < 0.84 ? c : a
  },
  checker: (x, y, w, d, [a, b]) => ((Math.floor(x / 0.24) + Math.floor(y / 0.24)) % 2 ? a : b),
  // the thin dark diamonds of a Moroccan rug, not quite straight
  diamonds: (x, y, w, d, [a, b]) => {
    const [u, v] = [x / 0.46 + Math.sin(y * 9) * 0.02, y / 0.62 + Math.sin(x * 11) * 0.02]
    const line = Math.min(Math.abs(wave(u + v) - 0.0), Math.abs(wave(u - v) - 0.0))
    return line < 0.085 ? b : a
  },
  // zigzag bands, like a kilim
  kilim: (x, y, w, d, [a, b, c]) => {
    const step = (x + wave(y / 0.22) * 0.09) / 0.3
    const band = ((Math.floor(step * 4) % 8) + 8) % 8
    return [a, a, b, c, c, b, a, b][band]
  },
  // A Persian carpet: a star shaped medallion in a field of small flowers,
  // inside three borders. It is the same in all four quarters.
  persian: (x, y, w, d, [a, b, c]) => {
    const [px, py] = [Math.abs(x), Math.abs(y)]
    const edge = Math.min(w / 2 - px, d / 2 - py)
    const along = w / 2 - px < d / 2 - py ? py : px
    const dark = mix(a, [0.08, 0.07, 0.1], 0.6)
    if (edge < 0.022) return dark
    if (edge < 0.045) return wave(along / 0.05) > 0.5 ? b : c
    if (edge < 0.055) return dark
    if (edge < 0.175) {
      // the wide border: flowers linked by a wavy stem
      const [u, v] = [(((along / 0.17) % 1) + 1) % 1 - 0.5, (edge - 0.115) / 0.17]
      const flower = Math.hypot(u, v) - 0.17 - 0.06 * Math.cos(Math.atan2(v, u) * 6)
      if (flower < -0.13) return c
      if (flower < 0) return b
      return Math.abs(v - Math.sin(u * Math.PI * 2) * 0.24) < 0.035 ? b : mix(c, dark, 0.45)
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
    if (far < 0.19) return Math.cos(angle * 24) > 0.2 ? mix(c, dark, 0.4) : b
    if (far < 0.2) return dark
    if (far < 0.225) return b
    // corner pieces repeat the medallion
    const corner = Math.hypot((w / 2 - 0.2 - px) / w, (d / 2 - 0.2 - py) / d) * (1 + 0.08 * Math.cos(Math.atan2(d / 2 - py, w / 2 - px) * 14))
    if (corner < 0.17) return corner > 0.155 ? b : corner < 0.06 ? b : wave(corner * 40) > 0.62 ? b : mix(c, dark, 0.4)
    // the field: rows of small flowers
    const row = Math.floor(py / 0.085)
    const [u, v] = [(((px / 0.11 + (row % 2) * 0.5) % 1) + 1) % 1 - 0.5, (((py / 0.085) % 1) + 1) % 1 - 0.5]
    const bud = Math.hypot(u, v) - 0.16 - 0.07 * Math.cos(Math.atan2(v, u) * 5)
    if (bud < -0.13) return c
    if (bud < 0) return b
    return Math.abs(u + v * 0.6) < 0.035 ? mix(a, b, 0.4) : a
  },
}

const rugMaterial = ({ width: W, depth: D, parts, options }) => {
  const { color, color2 = '#efe6d4', color3 = '#1f3a4d' } = parts.rug
  const colors = [color, color2, color3].map(rgb)
  const [w, h] = [Math.min(768, Math.round(W * 300)), Math.min(768, Math.round(D * 300))]
  const paint = rugs[options.pattern] || rugs.plain
  const worn = clouds(w, h, 5, 5, 4, 7)
  const next = random(2)
  const map = colorMap(w, h, (p, x, y, pixel) => {
    const at = paint((x / w - 0.5) * W, (y / h - 0.5) * D, W, D, colors)
    // hand spun wool is never dyed evenly
    const shade = 0.88 + (worn[p] - 0.5) * 0.24 + (next() - 0.5) * 0.12
    for (let i = 0; i < 3; i++) pixel[i] = at[i] * shade
  })
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping
  const pile = texture(options.pattern === 'jute' ? 'wicker' : 'wool')
  const normalMap = pile.normalMap.clone()
  normalMap.repeat.set(W / pile.size[0], D / pile.size[1])
  normalMap.needsUpdate = true
  return new THREE.MeshStandardMaterial({ map, normalMap, roughness: 1, vertexColors: true, normalScale: new THREE.Vector2(1.1, 1.1) })
}

// Pictures: hills in the evening light, or a few large calm shapes
const pictures = {
  hills: (colors, seed) => {
    const n = 256
    const ridges = [0, 1, 2, 3].map((i) => clouds(n, 1, 3 + i, 1, 4, seed + i))
    const [sky, land] = colors
    const light = mix(sky, [1, 0.96, 0.86], 0.72)
    return (x, y) => {
      const v = 1 - y / n
      for (let i = 3; i >= 0; i--) {
        const top = 0.1 + (3 - i) * -0.0 + i * 0.13 + ridges[i][x] * 0.22
        if (i === 0 ? v < top : v < top && !nearer(ridges, i, x, v)) return mix(land, light, i * 0.24)
      }
      const sun = Math.hypot(x / n - 0.66, v - 0.76)
      if (sun < 0.085) return [0.95, 0.72, 0.42]
      return mix(light, sky, Math.max(0, v - 0.45) * 0.9)
    }
  },
  shapes: (colors, seed) => {
    const n = 256
    const next = random(seed)
    const [a, b] = colors
    const paper = [0.94, 0.91, 0.85]
    const spots = Array.from({ length: 5 }, (_, i) => ({ x: 0.2 + next() * 0.6, y: 0.2 + next() * 0.6, rx: 0.12 + next() * 0.2, ry: 0.1 + next() * 0.24, color: [a, b, mix(a, paper, 0.5), mix(b, paper, 0.4), [0.16, 0.16, 0.17]][i] }))
    return (x, y) => {
      const [u, v] = [x / n, y / n]
      for (const s of spots) if (((u - s.x) / s.rx) ** 2 + ((v - s.y) / s.ry) ** 2 < 1) return s.color
      return paper
    }
  },
}
const nearer = (ridges, i, x, v) => {
  for (let k = i - 1; k >= 0; k--) if (v < 0.1 + k * 0.13 + ridges[k][x] * 0.22) return true
  return false
}

const artMaterial = ({ width, height, parts, options }) => {
  const { color, color2 = '#3c5a4e' } = parts.art
  const paint = (pictures[options.art] || pictures.hills)([color, color2].map(rgb), Math.round(width * 100 + height * 10))
  const map = colorMap(256, 256, (p, x, y, pixel) => paint(x, 255 - y).forEach((v, i) => (pixel[i] = v)))
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping
  return new THREE.MeshStandardMaterial({ map, roughness: 0.85 })
}

// the materials that need the whole recipe, by the name of the part
const painted = { rug: rugMaterial, art: artMaterial }

export default painted
