// Turns a recipe into something that can be placed like a catalogue item:
// with a name, a real size and the height it hangs or stands at.

import describe from './describe.jsx'
import { completeRecipe, fitSize, liftOf, shortRecipe } from './recipe.jsx'

const toItem = (recipe, size, name) => {
  const full = completeRecipe(recipe)
  const real = fitSize(full.type, size)
  return { id: 'made-' + full.type, name: name || describe(full), ...real, lift: liftOf(full, real), recipe: shortRecipe(full) }
}

export default toItem
