// The recipe of a made model: which type it is, its options and its colours.
//
//   { type: 'sofa', options: { arms: 'round', pillows: 2, ... },
//     parts: { body: { material: 'velvet', color: '#1f5b4c' }, ... } }
//
// Its size is not in the recipe but on the piece itself, like for every
// other piece of furniture. Recipes are saved with the project and travel in
// share links, so nobody has to upload a model file.

import types from './types.jsx'
import materials from './materials.jsx'

export const clamp = (value, low, high) => Math.min(high, Math.max(low, value))

const isColor = (value) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)

// Fills in everything a recipe leaves out, and drops everything that makes
// no sense. Recipes also arrive from files and links that anybody can edit,
// so nothing in them is trusted: unknown words simply become the normal
// choice. Returns null if there is no such type.
export const completeRecipe = (recipe) => {
  const type = types[recipe?.type]
  if (!type) return null

  const options = {}
  for (const [name, choices] of Object.entries(type.options)) {
    const asked = recipe.options?.[name]
    options[name] = Object.hasOwn(choices, asked) ? asked : Object.keys(choices)[0]
  }
  for (const [name, [low, normal, high]] of Object.entries(type.counts || {})) {
    const asked = recipe.options?.[name]
    options[name] = Number.isFinite(asked) ? clamp(Math.round(asked), low, high) : normal
  }

  const parts = {}
  for (const [name, normal] of Object.entries(type.parts)) {
    // a part that follows another one looks the same until it is changed
    const leader = normal.follows ? { ...normal, ...recipe.parts?.[normal.follows] } : normal
    const asked = recipe.parts?.[name] || {}
    const part = {
      material: normal.kinds?.includes(asked.material) && (materials[asked.material] || asked.material === normal.material) ? asked.material : leader.material,
      color: isColor(asked.color) ? asked.color : leader.color,
    }
    for (const extra of ['color2', 'color3']) {
      if (normal[extra]) part[extra] = isColor(asked[extra]) ? asked[extra] : normal[extra]
    }
    parts[name] = part
  }
  return { type: recipe.type, options, parts }
}

// Some choices need another size: a corner desk is deeper, a round mirror as
// high as it is wide. Returns those sides for the chosen options.
export const optionSize = (name, options = {}) =>
  Object.entries(types[name].sizes || {}).reduce((sum, [choice, size]) => {
    const [option, value] = choice.split('=')
    return options[option] === value ? { ...sum, ...size } : sum
  }, {})

// How high above the floor a new piece is put. Lamps and fans hang from the
// ceiling, which is 10 feet high in this app (see buildWalls.jsx).
const CEILING = 3.048
export const liftOf = (recipe, size) => {
  const type = types[recipe.type]
  if (type.hangs) return CEILING - size.height
  return optionSize(recipe.type, recipe.options).lift ?? type.lift ?? 0
}

// True for what is fixed to a wall instead of standing on something
export const isOnWall = ({ type, options }) => Boolean(types[type].onWall) || options?.standing === 'no'

// The size a new piece of this type gets, or the nearest one that can be made
export const fitSize = (name, size = {}) => {
  const type = types[name]
  const [width, depth, height] = ['width', 'depth', 'height'].map((side, i) =>
    clamp(Number.isFinite(size[side]) ? size[side] : type.size[i], type.limits[0][i], type.limits[1][i])
  )
  return { width, depth, height }
}

// Only what differs from the normal choice, to keep saved projects and share
// links short
export const shortRecipe = (recipe) => {
  const full = completeRecipe(recipe)
  const normal = completeRecipe({ type: recipe.type })
  const short = { type: full.type }
  const options = Object.entries(full.options).filter(([name, value]) => normal.options[name] !== value)
  // a follower is only written down when it differs from its leader
  const plain = completeRecipe({ type: recipe.type, parts: Object.fromEntries(Object.entries(full.parts).filter(([name]) => !types[recipe.type].parts[name].follows)) })
  const parts = Object.entries(full.parts).filter(([name, part]) => JSON.stringify((types[recipe.type].parts[name].follows ? plain : normal).parts[name]) !== JSON.stringify(part))
  if (options.length) short.options = Object.fromEntries(options)
  if (parts.length) short.parts = Object.fromEntries(parts)
  return short
}
