// The floors: wooden boards, herringbone, tiles, marble, concrete, carpet.
//
// Like the furniture maker's patterns (maker/textures.jsx) they are worked
// out in code, painted around white, and coloured by the floor colour the
// user picks. So "Walnut" and "Light oak" are the same boards in two
// colours, and every other colour works too.

import * as THREE from 'three'
import texture, { bumpMap, colorMap } from '../maker/textures.jsx'
import { clouds, random } from '../maker/noise.jsx'
import { floorStyleOf } from '../data/finishes.jsx'

// Reads the wood grain of the maker, so floor and furniture are cut from
// the same tree. Each board takes its piece from another place.
const grainReader = () => {
  const { data, width, height } = texture('wood').map.image
  return (x, y) => {
    const p = (((y | 0) % height) * width + ((x | 0) % width)) * 4
    return [data[p] / 255, data[p + 1] / 255, data[p + 2] / 255]
  }
}

// One pixel of a board. place = [along, across] in pixels, edge = how many
// pixels it is away from the nearest joint.
const boardPixel = (pixel, grain, board, [along, across], edge) => {
  const [r, g, b] = grain(along * 1.25 + board.x, across * 1.25 + board.y)
  // the joint: a thin dark line with slightly rounded edges beside it
  const joint = edge < 1 ? 0.42 : edge < 2 ? 0.78 : 1
  // a floor is lacquered and walked on, its grain is quieter than a table's
  const quiet = (value) => (0.45 + value * 0.55) * board.tone * joint
  pixel[0] = quiet(r)
  pixel[1] = quiet(g)
  pixel[2] = quiet(b)
  return joint
}

const newBoard = (next) => ({ x: next() * 1024, y: next() * 512, tone: 0.86 + next() * 0.16 })

// Long boards, laid like most wooden floors: every row starts somewhere else
const boards = () => {
  const n = 1024
  const rows = 13
  const grain = grainReader()
  const next = random(17)
  const lines = Array.from({ length: rows }, () => ({ shift: next(), pieces: [newBoard(next), newBoard(next)] }))
  const heights = new Float32Array(n * n)
  const map = colorMap(n, n, (p, x, y, pixel) => {
    const row = Math.floor((y / n) * rows)
    const across = y - (row * n) / rows
    const { shift, pieces } = lines[row]
    const place = ((x / n + shift) % 1) * 2 // two boards in a row
    const along = (place - Math.floor(place)) * (n / 2)
    const edge = Math.min(across, n / rows - across, along, n / 2 - along)
    heights[p] = boardPixel(pixel, grain, pieces[Math.floor(place)], [along, across], edge) * 1.4
  })
  return { map, normalMap: bumpMap(heights, n, n, 0.8), size: [1.95, 1.95] }
}

// Herringbone: short blocks, each one ending against the side of the next.
// The floor is a grid of squares as wide as a block. Going along a row, five
// squares belong to one lying block, the next five to five standing ones,
// and every row starts one square later than the row before.
const herringbone = () => {
  const n = 1024
  const long = 5 // a block is five times as long as it is wide
  const squares = long * 4 // the picture holds two repeats each way
  const one = n / squares
  const grain = grainReader()
  const next = random(29)
  const pieces = new Map()
  const pieceAt = (key) => pieces.get(key) || pieces.set(key, newBoard(next)).get(key)
  const wrap = (value, size) => ((value % size) + size) % size
  const heights = new Float32Array(n * n)
  const map = colorMap(n, n, (p, x, y, pixel) => {
    const [i, j] = [Math.floor(x / one), Math.floor(y / one)]
    const step = wrap(i - j, long * 2)
    const lying = step < long
    // how far this pixel is along its block, and across it
    const back = lying ? step : long * 2 - 1 - step
    const along = back * one + (lying ? x - i * one : y - j * one)
    const across = lying ? y - j * one : x - i * one
    const start = lying ? [wrap(i - step, squares), j, 'l'] : [i, wrap(j - back, squares), 's']
    const edge = Math.min(across, one - across, along, long * one - along)
    heights[p] = boardPixel(pixel, grain, pieceAt(start.join()), [along, across], edge) * 1.4
  })
  return { map, normalMap: bumpMap(heights, n, n, 0.8), size: [1.8, 1.8], turn: Math.PI / 4 }
}

// Square tiles with grout between them. slab gives a pixel's own shade.
const tiled = (n, count, grout, slab) => {
  const heights = new Float32Array(n * n)
  const one = n / count
  const map = colorMap(n, n, (p, x, y, pixel) => {
    const [i, j] = [Math.floor(x / one), Math.floor(y / one)]
    const edge = Math.min(x - i * one, (i + 1) * one - x, y - j * one, (j + 1) * one - y)
    slab(p, x, y, i + j * count, pixel)
    if (edge < grout) for (let k = 0; k < 3; k++) pixel[k] *= 0.66
    heights[p] = Math.min(1, edge / (grout + 1.5)) * 1.6
  })
  return { map, heights }
}

const tiles = () => {
  const n = 1024
  const cloud = clouds(n, n, 4, 4, 4, 37)
  const next = random(41)
  const tones = Array.from({ length: 9 }, () => 0.94 + next() * 0.06)
  const { map, heights } = tiled(n, 3, 1.6, (p, x, y, tile, pixel) => {
    pixel[0] = pixel[1] = pixel[2] = tones[tile] + (cloud[p] - 0.5) * 0.12
  })
  return { map, normalMap: bumpMap(heights, n, n, 0.9), size: [1.8, 1.8] }
}

// Polished marble in large slabs, each cut from another place
const marble = () => {
  const n = 1024
  const { data, width } = texture('marble').map.image
  const next = random(43)
  const cuts = Array.from({ length: 4 }, () => [(next() * width) | 0, (next() * width) | 0])
  const { map, heights } = tiled(n, 2, 0.8, (p, x, y, tile, pixel) => {
    const q = (((y + cuts[tile][1]) % width) * width + ((x + cuts[tile][0]) % width)) * 4
    for (let k = 0; k < 3; k++) pixel[k] = data[q + k] / 255
  })
  return { map, normalMap: bumpMap(heights, n, n, 0.35), size: [1.8, 1.8] }
}

const concrete = () => ({ ...texture('stone'), size: [2.6, 2.6] })
const carpet = () => ({ ...texture('wool'), size: [0.5, 0.5] })

// The finishes a floor can have (their names are in data/finishes.jsx).
// shine is how clearly it mirrors the light (0 is a mirror), bump how
// strongly joints and fibres are felt.
const finishes = {
  boards: { make: boards, shine: 0.55, bump: 0.6 },
  herringbone: { make: herringbone, shine: 0.52, bump: 0.6 },
  tiles: { make: tiles, shine: 0.24, bump: 0.7 },
  marble: { make: marble, shine: 0.12, bump: 0.5 },
  concrete: { make: concrete, shine: 0.62, bump: 0.35 },
  carpet: { make: carpet, shine: 1, bump: 1 },
}

// Every pattern is made once. A floor's texture coordinates are in metres,
// so the pattern only has to be told how many metres it covers.
const made = new Map()
const patternOf = (style) => {
  if (!made.has(style)) {
    const { map, normalMap, size, turn = 0 } = finishes[style].make()
    const lay = (picture) => {
      if (!picture) return null
      const laid = picture.clone() // concrete and carpet share theirs with the furniture
      laid.repeat.set(1 / size[0], 1 / size[1])
      laid.rotation = turn
      return laid
    }
    made.set(style, { map: lay(map), normalMap: lay(normalMap) })
  }
  return made.get(style)
}

// The pattern of a finish as a small picture, painted around white: for the
// 2D plan, which draws its floors without Three.js (canvas/planPictures.jsx)
export const floorTile = (style, size = 512) => {
  const { data, width, height } = patternOf(style).map.image
  const full = document.createElement('canvas')
  Object.assign(full, { width, height })
  full.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0)
  const small = document.createElement('canvas')
  small.width = small.height = size
  const ctx = small.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  // The rows of a texture start at the bottom, those of a picture at the top
  ctx.translate(0, size)
  ctx.scale(1, -1)
  ctx.drawImage(full, 0, 0, size, size)
  return small.toDataURL('image/webp', 0.8)
}

// Dresses an existing material, so changing the floor does not need the room
// to be built again
export const layFloor = (material, design) => {
  const style = floorStyleOf(design)
  const { shine, bump } = finishes[style]
  const { map, normalMap } = patternOf(style)
  material.color.set(design.floorColor)
  material.map = map
  material.normalMap = normalMap
  material.normalScale = new THREE.Vector2(bump, bump)
  material.roughness = shine
  material.needsUpdate = true
}
