// Changes a piece of furniture, by words ("longer, navy velvet, no pillows")
// or by hand. The panel in the editor and the Model Maker page both use it.
//
// piece is what a room or My Models holds: { name, width, depth, height, … }
// with a recipe (made here) or a model (a file). Everything here returns only
// the fields that change, so a piece keeps its place in the room.

import describe, { inSentence } from './describe.jsx'
import readLook from './readLook.jsx'
import readWords from './readWords.jsx'
import { completeRecipe, liftOf, shortRecipe } from './recipe.jsx'
import types from './types.jsx'

const sizeOf = ({ width, depth, height }) => ({ width, depth, height })
const a = (word) => (/^[aeiou]/.test(word) ? 'an ' : 'a ') + word

// A made piece gets another recipe or size
export const rebuilt = (piece, { recipe: next, size: nextSize }) => {
  const recipe = completeRecipe(piece.recipe)
  const changes = { ...nextSize, recipe: shortRecipe(next) }
  // its name follows, unless somebody gave it a name of their own
  if (piece.name === describe(recipe) || piece.name === types[recipe.type].label) changes.name = describe(next)
  // a hanging lamp keeps hanging from the ceiling, a clock moves to its wall
  const [before, after] = [liftOf(recipe, sizeOf(piece)), liftOf(next, nextSize)]
  if (before !== after) changes.lift = after
  return changes
}

// Returns { changes, understood, unknown }, or { problem } in words. When the
// words name another kind of furniture, `other` is true.
//   part   the part of a model file that is painted when none is named
const changeByWords = (piece, words, part) => {
  const size = sizeOf(piece)
  if (!piece.recipe) {
    const { color, size: nextSize, understood, unknown } = readLook(words, size)
    if (!understood.length) return { problem: 'This is a finished model: I can change its colour and size, like "dark green, longer".', unknown }
    return { changes: { ...nextSize, ...(color && part ? { colors: { ...piece.colors, [part]: color } } : {}) }, understood, unknown }
  }
  const recipe = completeRecipe(piece.recipe)
  const { recipe: next, size: nextSize, understood, unknown } = readWords(words, { recipe, size })
  if (next.type !== recipe.type) return { problem: `That is another piece of furniture. This one stays ${a(inSentence(types[recipe.type].label))}.`, other: true, unknown }
  if (!understood.length) return { problem: 'I did not get that. Try a colour, a material or a size, like "2 feet longer, navy velvet".', unknown }
  return { changes: rebuilt(piece, { recipe: next, size: nextSize }), understood, unknown }
}

export default changeByWords
