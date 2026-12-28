// Has everything a room is made of painted in the background, before the room
// is built: its floor, its doors and its made furniture (paint/paintAhead.jsx).
//
//   await paintRoom(design)
//   const room = buildRoom(design, ...)
//
// paintHouse does the same for a room that stands in its garden
// (outdoors.jsx), as in the editor.
//
// Building works without it too, only the page then stands still for as long
// as the painting takes.

import paintAhead, { arePainted } from '../paint/paintAhead.jsx'
import { patternsFor } from '../maker/makePiece.jsx'
import { recipeOf } from './buildFurniture.jsx'
import { floorPattern } from './floors.jsx'

// a piece with a model file brings its own pictures
const patternsOf = (piece) => {
  const recipe = recipeOf(piece)
  return recipe ? patternsFor(recipe, piece) : []
}

// The same for one piece. signal: see paintAhead.
export const paintPiece = (piece, signal) => paintAhead(patternsOf(piece), signal)
export const isPiecePainted = (piece) => arePainted(patternsOf(piece))

const paintRoom = (design) =>
  paintAhead([
    [floorPattern(design)],
    ...(design.openings.length ? [['wood']] : []), // doors and window sills
    ...design.furniture.flatMap(patternsOf),
  ])

export const paintHouse = (design) => Promise.all([paintRoom(design), paintAhead([['sky'], ['floor tiles']])])

export default paintRoom
