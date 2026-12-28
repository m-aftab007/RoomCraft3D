// Random numbers and smooth noise for the model maker.
//
// Everything here is "seeded": the same seed always gives the same numbers.
// So a sofa made today looks exactly the same when the project is opened
// again tomorrow, or by a friend on another computer.

// A random number function (0 to 1) that starts from a seed. This is the
// well known "mulberry32", short and good enough for pictures.
export const random = (seed) => {
  let state = seed | 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const smooth = (t) => t * t * (3 - 2 * t)

// One layer of soft blotches, as a list of width x height numbers from 0 to
// 1. across and down say how many blotches fit in it. The edges match up, so
// a texture made from it repeats without a visible line.
//
// Random numbers are put on a coarse grid and the pixels between are blended.
// Working row by row like this is many times faster than asking a noise
// function for every pixel, which matters because the textures are made in
// the browser while the visitor waits.
export const blotches = (width, height, across, down, seed) => {
  const next = random(seed)
  const grid = Float32Array.from({ length: across * down }, next)
  const out = new Float32Array(width * height)

  // for every column: which two grid columns it lies between, and how far
  const left = new Uint16Array(width)
  const right = new Uint16Array(width)
  const mix = new Float32Array(width)
  for (let x = 0; x < width; x++) {
    const gx = (x / width) * across
    left[x] = Math.floor(gx) % across
    right[x] = (left[x] + 1) % across
    mix[x] = smooth(gx - Math.floor(gx))
  }

  for (let y = 0; y < height; y++) {
    const gy = (y / height) * down
    const top = (Math.floor(gy) % down) * across
    const bottom = ((Math.floor(gy) + 1) % down) * across
    const my = smooth(gy - Math.floor(gy))
    for (let x = 0; x < width; x++) {
      const a = grid[top + left[x]] + (grid[top + right[x]] - grid[top + left[x]]) * mix[x]
      const b = grid[bottom + left[x]] + (grid[bottom + right[x]] - grid[bottom + left[x]]) * mix[x]
      out[y * width + x] = a + (b - a) * my
    }
  }
  return out
}

// Several layers on top of each other, each twice as fine and half as strong
// as the one before: the classic recipe for clouds, stone and wood.
export const clouds = (width, height, across, down, layers, seed) => {
  const out = new Float32Array(width * height)
  let strength = 0.5
  let total = 0
  for (let i = 0; i < layers; i++) {
    const layer = blotches(width, height, across << i, down << i, seed + i * 17)
    for (let p = 0; p < out.length; p++) out[p] += layer[p] * strength
    total += strength
    strength /= 2
  }
  for (let p = 0; p < out.length; p++) out[p] /= total
  return out
}

// Smooth noise in space, -1 to 1, for denting the surface of cushions.
const hash = (x, y, z, seed) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647) + Math.imul(seed, 974711)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1
}

export const lumps = (x, y, z, seed = 0) => {
  const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)]
  const [u, v, w] = [smooth(x - ix), smooth(y - iy), smooth(z - iz)]
  let sum = 0
  for (let i = 0; i < 8; i++) {
    const [dx, dy, dz] = [i & 1, (i >> 1) & 1, i >> 2]
    const share = (dx ? u : 1 - u) * (dy ? v : 1 - v) * (dz ? w : 1 - w)
    sum += share * hash(ix + dx, iy + dy, iz + dz, seed)
  }
  return sum
}
