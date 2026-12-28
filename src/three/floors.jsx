// The floors: wooden boards, herringbone, tiles, marble, concrete, carpet.
//
// Like the furniture maker's patterns they are worked out in code
// (paint/floorPatterns.jsx), painted around white, and coloured by the floor
// colour the user picks. So "Walnut" and "Light oak" are the same boards in two
// colours, and every other colour works too.

import * as THREE from 'three'
import texture from '../maker/textures.jsx'
import { floorStyleOf } from '../data/finishes.jsx'

// The finishes a floor can have (their names are in data/finishes.jsx).
//   pattern  its name in paint/paint.jsx
//   size     how many metres one repeat covers
//   turn     how far it is turned, in radians
//   shine    how clearly it mirrors the light (0 is a mirror)
//   bump     how strongly joints and fibres are felt
const finishes = {
  boards: { pattern: 'floor boards', size: 1.95, shine: 0.55, bump: 0.6 },
  herringbone: { pattern: 'floor herringbone', size: 1.8, turn: Math.PI / 4, shine: 0.52, bump: 0.6 },
  tiles: { pattern: 'floor tiles', size: 1.8, shine: 0.24, bump: 0.7 },
  marble: { pattern: 'floor marble', size: 1.8, shine: 0.12, bump: 0.5 },
  concrete: { pattern: 'stone', size: 2.6, shine: 0.62, bump: 0.35 },
  carpet: { pattern: 'wool', size: 0.5, shine: 1, bump: 1 },
}

// The pattern a design's floor is made of, for paintRoom.jsx
export const floorPattern = (design) => finishes[floorStyleOf(design)].pattern

// Every pattern is laid out once. A floor's texture coordinates are in metres,
// so the pattern only has to be told how many metres it covers.
const made = new Map()
const patternOf = (style) => {
  if (!made.has(style)) {
    const { pattern, size, turn = 0 } = finishes[style]
    const { map, normalMap } = texture(pattern)
    const lay = (picture) => {
      const laid = picture.clone() // concrete and carpet share theirs with the furniture
      laid.repeat.set(1 / size, 1 / size)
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
