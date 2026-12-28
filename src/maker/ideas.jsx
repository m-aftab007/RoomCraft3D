// What could be said next about a piece: a few short phrases in the maker's
// own words. Each is tried first, so every one is understood and changes
// something.

import changeByWords from './change.jsx'
import dictionary from './words.jsx'
import types from './types.jsx'
import { completeRecipe } from './recipe.jsx'

// the first phrase in the dictionary for every choice of a design:
// 'arms=rolled' -> 'rolled arms'. Not one that also is a name: "chesterfield"
// means rolled arms on a sofa, but said to an armchair it asks for a sofa.
const sayings = new Map()
for (const [phrase, meanings] of dictionary) {
  if (meanings.some(({ type }) => type)) continue
  for (const { option, value } of meanings) {
    if (option && !sayings.has(`${option}=${value}`)) sayings.set(`${option}=${value}`, phrase)
  }
}

// looks that suit what the main part can be made of
const looks = {
  velvet: ['emerald velvet', 'navy velvet', 'tan leather', 'cream boucle', 'rust linen', 'charcoal linen'],
  wood: ['walnut', 'white', 'oak', 'sage green', 'mahogany', 'dark blue'],
  rug: ['navy blue', 'maroon', 'beige', 'sage green'],
  cotton: ['sage green', 'terracotta', 'white', 'navy blue'],
  marble: ['white marble', 'walnut', 'black', 'oak'],
}
const lookFor = ({ kinds = [] }) => looks[Object.keys(looks).find((kind) => kinds.includes(kind))] || ['dark green', 'white', 'black']

const works = (piece, idea) => {
  const { problem, unknown, changes } = changeByWords(piece, idea)
  return !problem && !unknown.length && Object.entries(changes).some(([field, value]) => field !== 'name' && JSON.stringify(value) !== JSON.stringify(piece[field]))
}

// n makes the next answer offer something else
const ideasFor = (piece, n = 0) => {
  if (!piece.recipe) return ['dark green', 'longer', 'navy blue', 'smaller'].slice(n % 2, (n % 2) + 3)
  const recipe = completeRecipe(piece.recipe)
  const type = types[recipe.type]
  const parts = Object.entries(type.parts).filter(([, rule]) => !rule.hidden)
  const ideas = []
  const colors = parts.length ? lookFor(parts[0][1]) : []
  if (colors.length) ideas.push([...colors.slice(n % colors.length), ...colors].find((look) => works(piece, look)))
  // golden legs suit almost everything
  const legs = parts.find(([name]) => name === 'legs' || name === 'base')
  if (legs && legs !== parts[0] && legs[1].kinds?.includes('metal') && recipe.parts[legs[0]].material !== 'metal') ideas.push('golden legs')
  const other = Object.entries(type.options)
    .flatMap(([option, choices]) => Object.keys(choices).map((value) => value !== recipe.options[option] && sayings.get(`${option}=${value}`)))
    .filter((saying) => saying && works(piece, saying))
  // two of them, from different ends of the list
  for (const i of [n, n + Math.ceil(other.length / 2)]) if (other.length) ideas.push(other[i % other.length])
  const sizes = ['longer', 'taller', 'smaller', 'bigger'].filter((size) => works(piece, size))
  if (sizes.length) ideas.push(sizes[n % sizes.length])
  return [...new Set(ideas.filter(Boolean))].slice(0, 5)
}

export default ideasFor
