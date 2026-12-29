// What kind of furniture a piece is, for the planner. Made pieces say it in
// their recipe. The artists' models only have a name, so theirs are listed.

import standardRecipes from '../data/standardRecipes.jsx'

const names = [
  ['sofa', /sofa(?!-set)|couch|loveseat|chesterfield/],
  ['armchair', /wingback|tub-chair|armchair|^modern-chair/],
  ['rocking', /rocking/],
  ['table', /dining-table|pedestal-table|tulip-table|round-table/],
  ['coffee', /coffee/],
  ['office', /office-chair/],
  ['chair', /chair/],
  ['stool', /stool/],
  ['tvunit', /tv-unit/],
  ['bedside', /bedside/],
  ['cabinet', /day-bed|cabinet|cupboard/],
  ['bed', /bed/],
  ['wardrobe', /wardrobe|closet/],
  ['dressing', /dressing/],
  ['drawers', /dresser|drawers/],
  ['shelf', /shelves|shelf|rack/],
  ['desk', /desk/],
  ['vase', /small-plant/],
  ['plant', /plant/],
  ['clock', /clock/],
  ['picture', /picture/],
]

const kindOf = (piece) => {
  const type = piece.recipe?.type || (!piece.model && standardRecipes[piece.itemId ?? piece.id]?.type)
  if (type) return type
  const id = piece.itemId ?? piece.kind ?? piece.id ?? ''
  const photo = id.match(/^photo-(.+)$/) // built from a photo, see photo/photoToModel.jsx
  if (photo) return photo[1]
  return names.find(([, words]) => words.test(id))?.[0] || (piece.lift > 0 ? 'picture' : 'cabinet')
}

export default kindOf

// The choices of a made piece: a sofa's chaise, the shape of a table
export const optionsOf = (piece) => (piece.recipe || (!piece.model && standardRecipes[piece.itemId ?? piece.id]))?.options || {}

// If not everything fits, the least important things are left out first
export const importance = {
  bed: 100, bunk: 100, charpai: 90, sofa: 95, table: 88, stove: 90, fridge: 90, counter: 88, toilet: 95, basin: 92, shower: 90, bathtub: 85, desk: 82, wardrobe: 84, washer: 70, tvunit: 68, tv: 66,
  chair: 62, office: 66, coffee: 58, bedside: 52, armchair: 50, lounge: 50, tub: 50, wingback: 50, rocking: 45, shelf: 46, showcase: 44, dressing: 60, drawers: 46, cabinet: 46, rack: 40, console: 38, bench: 34,
  mirror: 34, side: 30, pouf: 26, stool: 26, rug: 28, floorlamp: 24, tablelamp: 22, pendant: 24, fan: 30, ac: 30, ceilinglight: 23, tubelight: 23, walllight: 17, switchboard: 27, curtain: 26, plant: 20, picture: 18, clock: 16, vase: 14, basket: 12,
}

// The room a kind of furniture is most at home in, as somebody would say it
const homes = {
  bedroom: ['bed', 'bedside', 'wardrobe', 'dressing', 'drawers', 'charpai', 'tablelamp', 'bench'],
  'kids room': ['bunk'],
  'dining room': ['table', 'chair', 'showcase'],
  kitchen: ['counter', 'sink', 'stove', 'fridge'],
  bathroom: ['toilet', 'basin', 'shower', 'bathtub', 'washer'],
  study: ['desk', 'office', 'shelf'],
}
export const homeOf = (type) => Object.keys(homes).find((room) => homes[room].includes(type)) || 'living room'

export const seats = ['armchair', 'lounge', 'tub', 'wingback', 'rocking']
