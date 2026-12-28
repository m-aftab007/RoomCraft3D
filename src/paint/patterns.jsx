// The surfaces of the model maker: wood grain, woven cloth, leather, marble,
// cane... all worked out by the code below instead of downloaded as photos.
//
// That keeps the site light (there is no texture file to fetch), and one
// grey pattern can be tinted to any colour, because Three.js multiplies the
// pattern with the material's colour. So every pattern is painted around
// white: 1 leaves the colour as it is, less makes it darker.
//
// Each function returns { width, height, colors, bumps }: the pattern, and
// the small bumps that catch the light (see pixels.jsx). maker/textures.jsx
// makes textures of them.

import { blotches, clouds, random } from './noise.jsx'
import { bumpsOf, colorsOf } from './pixels.jsx'

// How many metres one repeat of a pattern covers, along and across, so a
// thread is as thick on a stool as it is on a sofa
export const sizes = {
  wood: [1.3, 0.65],
  cloth: [0.24, 0.24],
  wool: [0.32, 0.32],
  smoothCloth: [0.7, 0.7],
  cotton: [0.75, 0.75],
  leather: [0.3, 0.3],
  marble: [1.6, 1.6],
  stone: [0.8, 0.8],
  cane: [0.15, 0.15],
  wicker: [0.26, 0.26],
}

// Wood, with the grain running along the texture's width. Year rings are
// slanted stripes that a slow wave pushes around, then come fine fibres and
// the short dark pores you can feel on real oak.
const wood = () => {
  const [w, h] = [1024, 512]
  const wave = clouds(w, h, 2, 3, 3, 11)
  const fibre = clouds(w, h, 5, 90, 2, 23)
  const pores = blotches(w, h, 44, 250, 31)
  const tint = clouds(w, h, 2, 6, 2, 47)
  const heights = new Float32Array(w * h)

  const colors = colorsOf(w, h, (p, x, y, pixel) => {
    const ring = (y / h) * 15 + wave[p] * 4
    const place = ring - Math.floor(ring)
    // each ring slowly gets darker, then jumps back to light
    const dark = place < 0.88 ? place ** 2.6 : 0.72 * (1 - (place - 0.88) / 0.12)
    const pore = Math.max(0, pores[p] - 0.74) * 2.6
    const depth = Math.min(1, dark * 0.4 + fibre[p] * 0.42 + pore * 0.7 + tint[p] * 0.3 - 0.08)
    heights[p] = 1 - pore - fibre[p] * 0.35
    // dark wood is redder than light wood, so blue is taken away first
    pixel[0] = 1 - depth * 0.44
    pixel[1] = 1 - depth * 0.56
    pixel[2] = 1 - depth * 0.66
  })
  return { width: w, height: h, colors, bumps: bumpsOf(heights, w, h, 0.55) }
}

// Woven cloth: threads going over and under each other. No two threads are
// equally thick or equally dark, which is what makes linen look like linen.
const cloth = () => {
  const n = 512
  const threads = 96 // in each direction, on 24 cm of cloth
  const next = random(5)
  const warp = Array.from({ length: threads }, () => next())
  const weft = Array.from({ length: threads }, () => next())
  const uneven = clouds(n, n, 30, 30, 2, 8)
  const folds = clouds(n, n, 3, 3, 2, 14)
  const heights = new Float32Array(n * n)

  const colors = colorsOf(n, n, (p, x, y, pixel) => {
    const u = (x / n) * threads + (uneven[p] - 0.5) * 0.7
    const v = (y / n) * threads + (uneven[p] - 0.5) * 0.7
    const [i, j] = [(Math.floor(u) + threads) % threads, (Math.floor(v) + threads) % threads]
    const over = (i + j) % 2 === 0
    const across = over ? u - Math.floor(u) : v - Math.floor(v) // place across the upper thread
    const along = over ? v - Math.floor(v) : u - Math.floor(u)
    const round = Math.sin(across * Math.PI) * (0.55 + 0.45 * Math.sin(along * Math.PI))
    heights[p] = round * 0.6 + folds[p] * 5
    const shade = 0.8 + round * 0.14 + ((over ? warp[i] : weft[j]) - 0.5) * 0.13 + (uneven[p] - 0.5) * 0.1
    pixel[0] = pixel[1] = pixel[2] = shade
  })
  return { width: n, height: n, colors, bumps: bumpsOf(heights, n, n, 1.1) }
}

// Boucle and wool: small loops of yarn instead of flat threads
const wool = () => {
  const n = 512
  const loops = blotches(n, n, 72, 72, 3)
  const fine = blotches(n, n, 150, 150, 4)
  const heights = new Float32Array(n * n)
  const colors = colorsOf(n, n, (p, x, y, pixel) => {
    // folding the blotches in half draws a round loop around each of them
    const loop = 1 - Math.abs(loops[p] * 2 - 1)
    heights[p] = loop * 1.4 + fine[p] * 0.5
    pixel[0] = pixel[1] = pixel[2] = 0.66 + loop * 0.24 + fine[p] * 0.1
  })
  return { width: n, height: n, colors, bumps: bumpsOf(heights, n, n, 1.7) }
}

// Velvet has no visible threads, only places where the hair of the cloth was
// brushed the other way
const smoothCloth = () => {
  const n = 512
  const brushed = clouds(n, n, 4, 4, 4, 21)
  const hair = blotches(n, n, 250, 250, 22)
  const heights = new Float32Array(n * n)
  const colors = colorsOf(n, n, (p, x, y, pixel) => {
    heights[p] = brushed[p] * 9 + hair[p] * 0.25
    pixel[0] = pixel[1] = pixel[2] = 0.86 + (brushed[p] - 0.5) * 0.24 + (hair[p] - 0.5) * 0.06
  })
  return { width: n, height: n, colors, bumps: bumpsOf(heights, n, n, 0.9) }
}

// Bed linen: one even colour, only the light plays over small creases
const cotton = () => {
  const n = 512
  const creases = clouds(n, n, 5, 5, 3, 24)
  const fine = blotches(n, n, 220, 220, 25)
  const heights = new Float32Array(n * n)
  const colors = colorsOf(n, n, (p, x, y, pixel) => {
    // folding the clouds in half leaves thin ridges, like pressed-in creases
    heights[p] = Math.abs(creases[p] * 2 - 1) * 9 + fine[p] * 0.2
    pixel[0] = pixel[1] = pixel[2] = 0.94 + (creases[p] - 0.5) * 0.06 + (fine[p] - 0.5) * 0.04
  })
  return { width: n, height: n, colors, bumps: bumpsOf(heights, n, n, 0.7) }
}

// Leather is covered in small cells with creases between them. Every pixel
// looks for the two nearest cell middles: where both are equally far away
// lies a crease.
const leather = () => {
  const n = 512
  const cells = 46
  const next = random(9)
  const middles = Array.from({ length: cells * cells }, () => [next(), next(), next()])
  const worn = clouds(n, n, 4, 4, 3, 33)
  const heights = new Float32Array(n * n)
  const colors = colorsOf(n, n, (p, x, y, pixel) => {
    const [u, v] = [(x / n) * cells, (y / n) * cells]
    let near = 9
    let second = 9
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const [cx, cy] = [Math.floor(u) + dx, Math.floor(v) + dy]
        const middle = middles[((cy + cells) % cells) * cells + ((cx + cells) % cells)]
        const far = (cx + middle[0] - u) ** 2 + (cy + middle[1] - v) ** 2
        if (far < near) {
          second = near
          near = far
        } else if (far < second) second = far
      }
    }
    const crease = Math.min(1, (Math.sqrt(second) - Math.sqrt(near)) * 3.2)
    heights[p] = crease * 0.9 + worn[p] * 4
    const shade = 0.8 + crease * 0.08 + (worn[p] - 0.5) * 0.28
    pixel[0] = shade + 0.03
    pixel[1] = shade
    pixel[2] = shade - 0.02
  })
  return { width: n, height: n, colors, bumps: bumpsOf(heights, n, n, 0.75) }
}

// Marble: thin veins where a cloudy field crosses its middle value
const marble = () => {
  const n = 1024
  const a = clouds(n, n, 3, 3, 5, 61)
  const b = clouds(n, n, 5, 5, 5, 71)
  const soft = clouds(n, n, 2, 2, 3, 81)
  const colors = colorsOf(n, n, (p, x, y, pixel) => {
    const main = Math.exp(-Math.abs(a[p] - 0.5) * 95) * (0.35 + soft[p])
    const thin = Math.exp(-Math.abs(b[p] - 0.52) * 150) * 0.4
    const vein = Math.min(1, main + thin + (soft[p] - 0.5) * 0.35)
    pixel[0] = 1 - vein * 0.5
    pixel[1] = 1 - vein * 0.49
    pixel[2] = 1 - vein * 0.46
  })
  return { width: n, height: n, colors }
}

// Stone and concrete: soft clouds with small pits
const stone = () => {
  const n = 512
  const cloud = clouds(n, n, 3, 3, 5, 91)
  const pits = blotches(n, n, 90, 90, 92)
  const heights = new Float32Array(n * n)
  const colors = colorsOf(n, n, (p, x, y, pixel) => {
    const pit = Math.max(0, pits[p] - 0.84) * 4
    heights[p] = -pit + cloud[p] * 0.6
    pixel[0] = pixel[1] = pixel[2] = 0.86 + (cloud[p] - 0.5) * 0.3 - pit * 0.28
  })
  return { width: n, height: n, colors, bumps: bumpsOf(heights, n, n, 1) }
}

// Cane webbing, the woven seat of a "bent ki kursi": pairs of strips up,
// across and along both diagonals, with round holes between them. The holes
// are really see-through.
const cane = () => {
  const n = 512
  const repeat = 12 // squares in the pattern, each 1.25 cm wide
  const straw = blotches(n, n, 90, 90, 41)
  const heights = new Float32Array(n * n)
  // how high a strip lies at distance d from its middle line
  const strip = (d, half) => (d < half ? Math.sqrt(1 - (d / half) ** 2) : 0)
  const toLine = (value) => Math.abs(value - Math.round(value))

  const colors = colorsOf(n, n, (p, x, y, pixel) => {
    const [u, v] = [(x / n) * repeat, (y / n) * repeat]
    const over = (Math.floor(u) + Math.floor(v)) % 2 === 0 ? 0.25 : 0
    const up = Math.max(strip(Math.abs(toLine(u) - 0.09), 0.075), 0)
    const flat = Math.max(strip(Math.abs(toLine(v) - 0.09), 0.075), 0)
    // the diagonals pass through the middle of the squares
    const slash = strip(toLine(u + v) / Math.SQRT2, 0.085)
    const back = strip(toLine(u - v) / Math.SQRT2, 0.085)
    const top = Math.max(up && up + over, flat && flat + 0.25 - over, slash && slash * 0.8 + 0.3, back && back * 0.8 + 0.1)
    heights[p] = top * 2.4
    const shade = 0.52 + Math.min(1, top) * 0.36 + (straw[p] - 0.5) * 0.22
    pixel[0] = shade
    pixel[1] = shade * 0.97
    pixel[2] = shade * 0.9
    pixel[3] = Math.min(1, top * 3.5)
  })
  return { width: n, height: n, colors, bumps: bumpsOf(heights, n, n, 1.2) }
}

// Wicker and rattan: thick strands woven over and under upright sticks. Also
// used for jute rugs and laundry baskets.
const wicker = () => {
  const n = 512
  const [rows, sticks] = [20, 10]
  const straw = blotches(n, n, 160, 40, 51)
  const heights = new Float32Array(n * n)
  const colors = colorsOf(n, n, (p, x, y, pixel) => {
    const row = (y / n) * rows
    const place = row - Math.floor(row)
    // every second row goes behind the stick where its neighbour goes in front
    const swing = Math.cos((x / n) * sticks * Math.PI * 2 + (Math.floor(row) % 2) * Math.PI)
    const round = Math.sin(place * Math.PI)
    heights[p] = round * 3 + swing * 2.4
    pixel[0] = 0.5 + round * 0.24 + swing * 0.12 + (straw[p] - 0.5) * 0.28
    pixel[1] = pixel[0] * 0.98
    pixel[2] = pixel[0] * 0.92
  })
  return { width: n, height: n, colors, bumps: bumpsOf(heights, n, n, 0.9) }
}

export default { wood, cloth, wool, smoothCloth, cotton, leather, marble, stone, cane, wicker }
