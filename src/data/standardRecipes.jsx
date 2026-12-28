// Catalogue items that have no model file. The furniture maker builds them
// from these recipes (see maker/types.jsx for all the choices), at the size
// the catalogue gives. Before, they were shown as a few plain boxes.

const wood = (color) => ({ material: 'wood', color })
const paint = (color) => ({ material: 'paint', color })

const standardRecipes = {
  fridge: { type: 'fridge', options: { style: 'single' } },
  stove: { type: 'stove' },
  'sink-unit': { type: 'counter', options: { sink: 'yes', drawers: 0 } },
  counter: { type: 'counter' },
  toilet: { type: 'toilet' },
  basin: { type: 'basin' },
  bathtub: { type: 'bathtub' },
  shower: { type: 'shower' },
  'bath-cabinet': { type: 'cabinet', options: { front: 'shaker', legs: 'plinth', doors: 2, drawers: 0 }, parts: { body: paint('#e9ece8'), fronts: paint('#e9ece8') } },
  'bedside-table': { type: 'bedside' },
  'office-desk': { type: 'desk', options: { base: 'frame', drawers: 'right' } },
  'corner-desk': { type: 'desk', options: { corner: 'yes', drawers: 'left' } },
  'office-chair': { type: 'office' },
  rug: { type: 'rug' },
  'floor-lamp': { type: 'floorlamp' },
  'side-table': { type: 'side' },
  mirror: { type: 'mirror', options: { standing: 'no' }, parts: { frame: wood('#a8794f') } },
}

export default standardRecipes
