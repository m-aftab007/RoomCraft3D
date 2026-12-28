// Everything that can be painted, by name:
//   wood, cloth, leather...   patterns that repeat (patterns.jsx)
//   floor boards...           the floors (floorPatterns.jsx)
//   sky                       what is over the house (sky.jsx)
//   rug, art                  one single piece: `details` say in which size
//                             and colours (paintings.jsx)
//
// paint(name, details) returns { width, height, colors, bumps }. Each pattern
// is painted once and then kept, for all the furniture that uses it. Only a
// rug or a picture is given away, because it is used by one piece.
//
// Painting takes from 20 to 400 ms on the page's own thread, and nothing else
// can happen meanwhile. paintAhead.jsx has it done beforehand by a worker.

import { boards, herringbone, slabs, tiles } from './floorPatterns.jsx'
import { art, rug } from './paintings.jsx'
import patterns from './patterns.jsx'
import sky from './sky.jsx'

const painters = {
  ...patterns,
  'floor boards': () => boards(paint('wood')),
  'floor herringbone': () => herringbone(paint('wood')),
  'floor tiles': tiles,
  'floor marble': () => slabs(paint('marble')),
  sky,
  rug,
  art,
}

const MOST = 8 // rugs and pictures that were painted ahead and not fetched yet
const kept = new Map()
const single = new Map()

export const keyOf = (name, details) => (details ? name + JSON.stringify(details) : name)
export const isPainted = (key) => kept.has(key) || single.has(key)

// what a worker has painted
export const hand = (key, details, painted) => {
  if (!details) return kept.set(key, painted)
  single.set(key, painted)
  if (single.size > MOST) single.delete(single.keys().next().value)
}

const paint = (name, details) => {
  const key = keyOf(name, details)
  if (details) {
    const ready = single.get(key)
    single.delete(key)
    return ready || painters[name](details)
  }
  if (!kept.has(key)) kept.set(key, painters[name]())
  return kept.get(key)
}

export default paint
