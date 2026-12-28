// The quick way from a photo to a model: the furniture maker builds a piece
// of the same kind in the colours of the photo. It takes no time, nothing
// leaves the computer, and like every made piece it can be changed in every
// detail. But its design is the maker's own and not a copy of the photo.
//
// What the piece is comes from the user's words, because colours alone do
// not say whether a brown thing is a table or a bed.

import types from '../maker/types.jsx'
import readWords from '../maker/readWords.jsx'
import toItem from '../maker/toItem.jsx'
import { clamp, completeRecipe } from '../maker/recipe.jsx'
import { inGoodLight, isGrey, isWood, woodInLight } from './guessLooks.jsx'
import { apart, groupColors, toHex } from './lab.jsx'

// Where in the picture each part of a kind is found, from the top of the
// furniture (0) to its bottom (1)
const sofa = { body: [0.12, 0.72], legs: [0.95, 1] }
const table = { top: [0, 0.14], base: [0.45, 1] }
const chest = { body: [0.08, 0.88] }
const places = {
  sofa, armchair: sofa, tub: sofa, wingback: sofa, pouf: { body: [0.1, 0.8] }, bench: { body: [0, 0.35], legs: [0.6, 1] },
  chair: { seat: [0.45, 0.62], frame: [0.72, 1] }, lounge: { seat: [0.45, 0.65], frame: [0.76, 1] }, rocking: { seat: [0.45, 0.62], frame: [0.72, 1] },
  office: { seat: [0.05, 0.6], legs: [0.86, 1] }, stool: { seat: [0, 0.2], frame: [0.4, 1] },
  bed: { head: [0, 0.28], cover: [0.42, 0.75], frame: [0.82, 1] }, bunk: { frame: [0, 1] }, charpai: { frame: [0.5, 1], sheet: [0, 0.3] },
  table, coffee: table, side: table, console: table, desk: table,
  wardrobe: chest, cabinet: chest, drawers: chest, shelf: chest, showcase: chest, tvunit: chest, bedside: chest, rack: chest, dressing: { body: [0.55, 0.95] },
  floorlamp: { shade: [0, 0.25], base: [0.4, 1] }, tablelamp: { shade: [0, 0.4], base: [0.6, 1] }, pendant: { shade: [0.5, 1] },
  mirror: { frame: [0, 1] }, curtain: { cloth: [0.1, 1] }, plant: { pot: [0.8, 1] }, vase: { pot: [0.45, 1] }, basket: { body: [0.2, 1] },
  fridge: { body: [0, 1] }, washer: { body: [0, 1] }, counter: { top: [0, 0.08], fronts: [0.15, 0.9] },
}
// kinds that photos show straight from the front, so their width can be seen
const FLAT = ['wardrobe', 'cabinet', 'drawers', 'shelf', 'showcase', 'tvunit', 'rack', 'curtain', 'mirror', 'fridge']
const CLOTH = ['linen', 'velvet', 'boucle', 'cotton', 'leather']

// The colour that covers most of a strip of the furniture
const colorAt = ({ inside, lab, width, box }, [from, to]) => {
  const colors = []
  const high = box.bottom - box.top + 1
  for (let y = Math.floor(box.top + high * from); y < box.top + high * to; y++) {
    for (let x = box.left; x <= box.right; x++) if (inside[y * width + x]) colors.push(lab[y * width + x])
  }
  if (colors.length < 12) return null
  const [largest] = groupColors(colors, { count: 5, merge: 13 })
  return inGoodLight(colors.filter((color) => apart(color, largest.center) < 16))
}

// What a part of that colour is made of, if it can be
const materialFor = (color, { kinds = [], material }) => {
  if (CLOTH.some((name) => kinds.includes(name))) return material
  if (isWood(color) && kinds.includes('wood')) return 'wood'
  if (isGrey(color) && color[0] < 30 && kinds.includes('iron')) return 'iron'
  return kinds.includes('paint') ? 'paint' : material
}

// cut: from cutOut. text: what the user says it is, like "wooden chair with
// a cream cushion". Returns { item, colors }, or null if the text names no
// furniture.
const cleanCopy = (cut, text) => {
  const { recipe, size } = readWords(text)
  if (!recipe) return null
  const { parts, sizes } = types[recipe.type]
  const plain = completeRecipe({ type: recipe.type })
  const full = completeRecipe(recipe)
  const found = {}
  for (const [name, strip] of Object.entries(places[recipe.type] || {})) {
    // what was said is worth more than what is seen
    const said = JSON.stringify(full.parts[name]) !== JSON.stringify(plain.parts[name])
    const seen = !said && parts[name] && colorAt(cut, strip)
    if (!seen) continue
    const material = materialFor(seen, parts[name])
    const color = material === 'wood' ? woodInLight(seen) : seen
    found[name] = color
    full.parts[name] = { ...full.parts[name], material, color: toHex(color) }
  }
  // a seat in the colour of the wooden frame is no cushion
  if (found.seat && found.frame && isWood(found.seat) && apart(found.seat, found.frame) < 9 && full.options.seat === 'padded' && types[recipe.type].options.seat.wood) {
    Object.assign(full.options, { seat: 'wood', back: full.options.back === 'padded' ? 'slats' : full.options.back })
  }
  const { box } = cut
  const usual = plain && types[recipe.type].size
  const real = { ...size }
  if (FLAT.includes(recipe.type) && size.width === usual[0] && !sizes) {
    const seen = ((box.right - box.left + 1) / (box.bottom - box.top + 1)) * size.height
    real.width = clamp(seen, usual[0] * 0.6, usual[0] * 1.5)
  }
  return { item: toItem(full, real), colors: Object.entries(found).map(([name, color]) => ({ part: parts[name].label, color: toHex(color) })) }
}

export default cleanCopy
