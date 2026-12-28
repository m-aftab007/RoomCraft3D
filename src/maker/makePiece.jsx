// Builds the 3D model for a recipe.
//
// The model is built at exactly the size asked for. A sofa made one metre
// longer gets another seat instead of being pulled wider, which is the big
// difference with a model that comes from a file.

import * as THREE from 'three'
import types from './types.jsx'
import { completeRecipe, fitSize } from './recipe.jsx'
import materials from './materials.jsx'
import painted from './paintedMaterials.jsx'
import startKit from './kit.jsx'

// yes/no choices are easier for the builders as true and false
const plain = (options) =>
  Object.fromEntries(Object.entries(options).map(([name, value]) => [name, value === 'yes' ? true : value === 'no' ? false : value]))

const build = (recipe, size) => {
  const kit = startKit({ ...recipe, ...size })
  const type = types[recipe.type]
  type.make(kit, { ...recipe, ...size, options: plain(recipe.options) })
  const piece = kit.finish()
  if (!type.fit) return piece

  // leaves and folds of cloth end where they like, so these are stretched
  // a little to fill the size that was asked for
  const box = new THREE.Box3().setFromObject(piece)
  const real = box.getSize(new THREE.Vector3())
  const middle = box.getCenter(new THREE.Vector3())
  const scale = new THREE.Vector3(size.width / real.x, size.height / real.y, size.depth / real.z)
  piece.scale.copy(scale)
  piece.position.set(-middle.x * scale.x, -box.min.y * scale.y, -middle.z * scale.z)
  return new THREE.Group().add(piece)
}

// The last models are kept, so four of the same chair are built only once
// and share their shapes. The oldest ones are thrown away again; whatever is
// still in a room keeps working, only its memory is given back later.
const KEEP = 80
const cache = new Map()

const read = (recipe, size) => {
  const full = completeRecipe(recipe)
  if (!full) throw new Error('Unknown kind of furniture: ' + recipe?.type)
  const real = fitSize(full.type, size)
  return { full, real, key: JSON.stringify([full, real]) }
}

// The patterns a piece is going to need, as a list for paintAhead. A piece
// that was built before needs none.
export const patternsFor = (recipe, size = {}) => {
  const { full, real, key } = read(recipe, size)
  if (cache.has(key)) return []
  return Object.entries(full.parts).flatMap(([name, { material }]) => {
    if (painted[name]) return painted[name].needs({ ...full, ...real })
    const { pattern } = materials[material] || {}
    return pattern ? [[pattern]] : []
  })
}

// recipe: { type, options, parts }, size: { width, depth, height } in metres.
// Returns a group that must not be changed: use a clone (see fitModel).
const makePiece = (recipe, size = {}) => {
  const { full, real, key } = read(recipe, size)
  if (!cache.has(key)) {
    cache.set(key, build(full, real))
    if (cache.size > KEEP) cache.delete(cache.keys().next().value)
  }
  return cache.get(key)
}

export default makePiece
