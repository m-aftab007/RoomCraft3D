// The floors that have a pattern of their own: wooden boards, herringbone,
// tiles and slabs of marble. (Concrete and carpet use the stone and the wool
// of the furniture.) three/floors.jsx lays them in a room.
//
// Like the patterns in patterns.jsx they are plain numbers, painted around
// white, so a floor can have any colour.

import { clouds, random } from './noise.jsx'
import { bumpsOf, colorsOf } from './pixels.jsx'

const n = 1024 // pixels each way, for all of them

// One pixel of a board, taken from the grain of the furniture's wood, so
// floor and furniture are cut from the same tree. along and across say where
// on the board it is, in pixels, and edge how far away the nearest joint is.
// Returns how high the floor is there: lower in a joint.
const boardPixel = (pixel, wood, board, along, across, edge) => {
  const row = ((across * 1.25 + board.y) | 0) % wood.height
  const p = (row * wood.width + (((along * 1.25 + board.x) | 0) % wood.width)) * 4
  // the joint: a thin dark line with slightly rounded edges beside it
  const joint = edge < 1 ? 0.42 : edge < 2 ? 0.78 : 1
  // a floor is lacquered and walked on, its grain is quieter than a table's
  for (let i = 0; i < 3; i++) pixel[i] = (0.45 + (wood.colors[p + i] / 255) * 0.55) * board.tone * joint
  return joint
}

// every board is cut from another place of the wood
const newBoard = (next) => ({ x: next() * 1024, y: next() * 512, tone: 0.86 + next() * 0.16 })

// Long boards, laid like most wooden floors: every row starts somewhere else
export const boards = (wood) => {
  const rows = 13
  const next = random(17)
  const lines = Array.from({ length: rows }, () => ({ shift: next(), pieces: [newBoard(next), newBoard(next)] }))
  const heights = new Float32Array(n * n)
  const colors = colorsOf(n, n, (p, x, y, pixel) => {
    const row = Math.floor((y / n) * rows)
    const across = y - (row * n) / rows
    const { shift, pieces } = lines[row]
    const place = ((x / n + shift) % 1) * 2 // two boards in a row
    const along = (place - Math.floor(place)) * (n / 2)
    const edge = Math.min(across, n / rows - across, along, n / 2 - along)
    heights[p] = boardPixel(pixel, wood, pieces[Math.floor(place)], along, across, edge) * 1.4
  })
  return { width: n, height: n, colors, bumps: bumpsOf(heights, n, n, 0.8) }
}

// Herringbone: short blocks, each one ending against the side of the next.
// The floor is a grid of squares as wide as a block. Going along a row, five
// squares belong to one lying block, the next five to five standing ones,
// and every row starts one square later than the row before.
export const herringbone = (wood) => {
  const long = 5 // a block is five times as long as it is wide
  const squares = long * 4 // the picture holds two repeats each way
  const one = n / squares
  const next = random(29)
  const wrap = (value, size) => ((value % size) + size) % size

  // for every square: the block it belongs to, and how many squares of the
  // block lie before it
  const blocks = new Map()
  const grid = Array.from({ length: squares * squares }, (_, at) => {
    const [i, j] = [at % squares, Math.floor(at / squares)]
    const step = wrap(i - j, long * 2)
    const lying = step < long
    const back = lying ? step : long * 2 - 1 - step
    const start = lying ? [wrap(i - step, squares), j, 'l'].join() : [i, wrap(j - back, squares), 's'].join()
    if (!blocks.has(start)) blocks.set(start, newBoard(next))
    return { board: blocks.get(start), lying, back }
  })

  const heights = new Float32Array(n * n)
  const colors = colorsOf(n, n, (p, x, y, pixel) => {
    const [i, j] = [Math.floor(x / one), Math.floor(y / one)]
    const { board, lying, back } = grid[j * squares + i]
    const [right, down] = [x - i * one, y - j * one] // where in the square
    const along = back * one + (lying ? right : down)
    const across = lying ? down : right
    const edge = Math.min(across, one - across, along, long * one - along)
    heights[p] = boardPixel(pixel, wood, board, along, across, edge) * 1.4
  })
  return { width: n, height: n, colors, bumps: bumpsOf(heights, n, n, 0.8) }
}

// Square tiles with grout between them, `count` each way. slab gives a
// pixel's own shade.
const tiled = (count, grout, strength, slab) => {
  const heights = new Float32Array(n * n)
  const one = n / count
  const colors = colorsOf(n, n, (p, x, y, pixel) => {
    const [i, j] = [Math.floor(x / one), Math.floor(y / one)]
    const edge = Math.min(x - i * one, (i + 1) * one - x, y - j * one, (j + 1) * one - y)
    slab(p, x, y, i + j * count, pixel)
    if (edge < grout) for (let k = 0; k < 3; k++) pixel[k] *= 0.66
    heights[p] = Math.min(1, edge / (grout + 1.5)) * 1.6
  })
  return { width: n, height: n, colors, bumps: bumpsOf(heights, n, n, strength) }
}

export const tiles = () => {
  const cloud = clouds(n, n, 4, 4, 4, 37)
  const next = random(41)
  const tones = Array.from({ length: 9 }, () => 0.94 + next() * 0.06)
  return tiled(3, 1.6, 0.9, (p, x, y, tile, pixel) => {
    pixel[0] = pixel[1] = pixel[2] = tones[tile] + (cloud[p] - 0.5) * 0.12
  })
}

// Polished marble in large slabs, each cut from another place
export const slabs = (marble) => {
  const { colors, width } = marble
  const next = random(43)
  const cuts = Array.from({ length: 4 }, () => [(next() * width) | 0, (next() * width) | 0])
  return tiled(2, 0.8, 0.35, (p, x, y, tile, pixel) => {
    const [right, down] = cuts[tile]
    const q = (((y + down) % width) * width + ((x + right) % width)) * 4
    for (let k = 0; k < 3; k++) pixel[k] = colors[q + k] / 255
  })
}
