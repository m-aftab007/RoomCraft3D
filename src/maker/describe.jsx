// Gives a made model a name: "Blue velvet sofa", "Walnut bookshelf"

import types from './types.jsx'
import { nameOfColor, nameOfWood } from './words.jsx'
import { completeRecipe } from './recipe.jsx'

const capital = (text) => text[0].toUpperCase() + text.slice(1)
// small letters, except where they would be wrong
export const inSentence = (text) => text.toLowerCase().replace(/\b(tv|ac)\b/g, (word) => word.toUpperCase()).replace(/\b(persian|moroccan)\b/g, capital)

const metals = { metal: 'brass', iron: 'metal', steel: 'steel', chrome: 'chrome' }

const describe = (recipe) => {
  const full = completeRecipe(recipe)
  const type = types[full.type]
  // a "walnut wooden armchair" says it twice
  const label = inSentence(type.label).replace(/^wooden /, '')
  const [main] = Object.keys(type.parts).filter((name) => !type.parts[name].hidden)
  // Described by its main part, unless that is not to be seen: a bed with a
  // wooden headboard, a chair without a cushion
  const { head, seat } = full.options
  const woodenBed = full.type === 'bed' && !['panel', 'channels', 'tufted'].includes(head)
  const name = woodenBed || (type.parts.frame && seat === 'wood') ? 'frame' : seat === 'cane' ? 'cane' : main
  if (!name || ['plant', 'vase', 'floorlamp', 'tablelamp', 'picture', 'ceilinglight', 'tubelight', 'walllight', 'switchboard'].includes(full.type)) return type.label
  const { material, color } = full.parts[name]

  if (material === 'wood') return capital(`${nameOfWood(color)} ${label}`)
  if (metals[material]) return capital(`${metals[material]} ${label}`)
  if (['velvet', 'leather', 'boucle'].includes(material)) return capital(`${nameOfColor(color)} ${material} ${label}`)
  if (['marble', 'glass', 'stone'].includes(material)) return capital(`${material} ${label}`)
  if (['cane', 'wicker'].includes(material)) return capital(`${color === type.parts[name].color ? '' : nameOfColor(color) + ' '}${material} ${label}`)
  if (full.type === 'rug') return capital(`${nameOfColor(color)} ${inSentence(type.options.pattern[full.options.pattern])} rug`)
  return capital(`${nameOfColor(color)} ${label}`)
}

export default describe
