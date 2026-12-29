// Dresses a piece of furniture in a style: the colours and materials come from
// the tables in styles.jsx, and what the user said about the piece itself wins.

import { shortRecipe } from '../maker/recipe.jsx'
import styles from './styles.jsx'

const cloth = (material, color) => ({ material, color })
const wood = (color) => ({ material: 'wood', color })
const paint = (color) => ({ material: 'paint', color })
const marble = (color = '#f3f1ec') => ({ material: 'marble', color })

// everything with doors or drawers
const box = (s) => ({ options: { front: s.front, handles: s.handles }, parts: { body: s.boxes[0], fronts: s.boxes[1], handles: s.metal, legs: wood(s.wood) } })

// What a kind of furniture looks like in a style, as a short recipe
const looks = {
  sofa: (s) => ({ options: { pillows: 2 }, parts: { body: s.main, pillows: cloth('linen', s.accent), legs: s.options.sofa?.legs === 'metal' ? s.metal : wood(s.wood) } }),
  armchair: (s) => ({ parts: { body: s.second, legs: s.options.armchair?.legs === 'metal' ? s.metal : wood(s.wood) } }),
  tub: (s) => ({ parts: { body: s.second, legs: wood(s.wood) } }),
  wingback: (s) => ({ parts: { body: s.second, legs: wood(s.wood) } }),
  lounge: (s) => ({ parts: { frame: wood(s.wood), seat: cloth('linen', s.second.color) } }),
  chair: (s) => ({ parts: { seat: s.second, frame: s.options.chair?.legs === 'metal' ? s.metal : wood(s.wood) } }),
  rocking: (s) => ({ parts: { frame: wood(s.wood) } }),
  stool: (s) => ({ parts: { seat: s.second, frame: wood(s.wood) } }),
  pouf: (s) => ({ parts: { body: cloth('boucle', s.accent) } }),
  bench: (s) => ({ parts: { body: s.second, legs: wood(s.wood) } }),
  bed: (s) => ({ parts: { head: s.main, frame: wood(s.wood), legs: wood(s.wood), cover: cloth('cotton', s.cover), throw: cloth('boucle', s.accent) } }),
  charpai: (s) => ({ parts: { frame: wood(s.wood) } }),
  table: (s) => ({ parts: { top: s.top, base: s.options.table?.base === 'frame' || s.options.table?.base === 'trestle' ? s.metal : wood(s.wood) } }),
  coffee: (s) => ({ parts: { top: s.top, base: s.options.coffee?.base === 'frame' ? s.metal : wood(s.wood) } }),
  side: (s) => ({ parts: { top: s.top, base: wood(s.wood) } }),
  console: (s) => ({ parts: { top: s.top, base: s.metal } }),
  desk: (s) => ({ options: { base: s.metal.material === 'iron' ? 'frame' : 'legs' }, parts: { top: wood(s.wood), base: s.metal.material === 'iron' ? s.metal : wood(s.wood), handles: s.metal } }),
  rack: (s) => ({ parts: { body: wood(s.wood), legs: s.metal } }),
  floorlamp: (s) => ({ parts: { base: s.metal } }),
  tablelamp: (s) => ({ parts: { base: { material: 'ceramic', color: s.accent } } }),
  pendant: (s) => ({ parts: { base: s.metal } }),
  walllight: (s) => ({ parts: { ring: s.metal } }),
  fan: (s) => ({ parts: { blades: wood(s.wood) } }),
  rug: (s) => ({ options: { pattern: s.rug[0] }, parts: { rug: { material: 'rug', color: s.rug[1], color2: s.rug[2], color3: s.rug[3] } } }),
  mirror: (s) => ({ parts: { frame: s.metal } }),
  curtain: (s) => ({ parts: { cloth: s.curtain, rod: s.metal } }),
  picture: (s) => ({ options: { art: s.art[0] }, parts: { art: { material: 'art', color: s.art[1], color2: s.art[2] }, frame: wood(s.wood) } }),
  clock: (s) => ({ parts: { case: wood(s.wood) } }),
  plant: (s) => ({ parts: { pot: { material: 'ceramic', color: s.pot } } }),
  vase: (s) => ({ parts: { pot: { material: 'ceramic', color: s.pot } } }),
  counter: (s) => ({ options: { front: s.front === 'cane' ? 'shaker' : s.front }, parts: { fronts: paint(s.kitchen), top: marble(), handles: s.metal } }),
  basin: (s) => ({ parts: { fronts: wood(s.wood) } }),
  dressing: (s) => ({ ...box(s), parts: { ...box(s).parts, seat: s.second } }),
}
for (const type of ['wardrobe', 'cabinet', 'drawers', 'shelf', 'showcase', 'tvunit', 'bedside']) looks[type] = box

// said is the recipe that came out of the user's words, if there were any
const dress = (type, style, said) => {
  const s = styles[style] || styles.warm
  const look = looks[type]?.(s) || {}
  const own = said ? shortRecipe(said) : { type }
  return {
    type,
    options: { ...s.options[type], ...look.options, ...own.options },
    parts: { ...look.parts, ...own.parts },
  }
}

export default dress
