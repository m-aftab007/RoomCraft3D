// Catalogue items that have no model file. The furniture maker builds them
// from these recipes (see maker/types.jsx for all the choices), at the size
// the catalogue gives.

const wood = (color) => ({ material: 'wood', color })
const paint = (color) => ({ material: 'paint', color })
const velvet = (color) => ({ material: 'velvet', color })
const linen = (color) => ({ material: 'linen', color })
const [WALNUT, OAK, WHITE, IVORY] = ['#6b4a33', '#b98b5e', '#f0efea', '#e9e2d3']

const standardRecipes = {
  fridge: { type: 'fridge', options: { style: 'single' } },
  'double-door-fridge': { type: 'fridge', options: { style: 'double' } },
  'washing-machine': { type: 'washer' },
  'cane-chair': { type: 'chair', options: { back: 'cane', seat: 'padded' }, parts: { seat: linen(IVORY) } },
  'bar-stool': { type: 'stool', options: { legs: 'metal' }, parts: { seat: { material: 'leather', color: '#8a5030' }, frame: { material: 'iron', color: '#26272a' } } },
  stove: { type: 'stove' },
  'sink-unit': { type: 'counter', options: { sink: 'yes', drawers: 0 } },
  counter: { type: 'counter' },
  toilet: { type: 'toilet' },
  basin: { type: 'basin' },
  bathtub: { type: 'bathtub' },
  shower: { type: 'shower' },
  'velvet-sofa': { type: 'sofa', options: { arms: 'round', pillows: 2 }, parts: { body: velvet('#1f5b4c'), pillows: linen('#e2d6c0') } },
  'l-shaped-sofa': { type: 'sofa', options: { chaise: 'right', pillows: 3 }, parts: { body: linen('#b9b2a4'), pillows: linen('#5f7a86') } },
  chesterfield: { type: 'sofa', options: { arms: 'rolled', back: 'tufted', legs: 'fancy', pillows: 0 }, parts: { body: { material: 'leather', color: '#6f3d24' } } },
  'cane-armchair': { type: 'lounge', options: { back: 'cane', seat: 'padded' }, parts: { seat: linen('#d8a24a') } },
  pouf: { type: 'pouf' },
  'marble-coffee-table': { type: 'coffee', options: { shape: 'round', base: 'drum' }, parts: { top: { material: 'marble', color: '#f3f1ec' }, base: wood(WALNUT) } },
  'console-table': { type: 'console' },
  tv: { type: 'tv' },
  'wall-tv': { type: 'tv', options: { standing: 'no' } },
  'padded-bed': { type: 'bed', options: { head: 'channels' }, parts: { head: velvet('#7f8f86') } },
  'king-bed': { type: 'bed', options: { head: 'tufted' }, parts: { head: linen('#cbbfa9'), cover: { material: 'cotton', color: '#d9cdb8' }, throw: { material: 'boucle', color: '#7d8f7c' } } },
  'single-bed': { type: 'bed', options: { head: 'slats', legs: 'block' }, parts: { cover: { material: 'cotton', color: '#6f92a8' } } },
  'bunk-bed': { type: 'bunk' },
  charpai: { type: 'charpai' },
  'modern-wardrobe': { type: 'wardrobe', options: { doors: 4, handles: 'long' }, parts: { body: paint(WHITE), fronts: wood(OAK) } },
  'mirror-wardrobe': { type: 'wardrobe', options: { doors: 3, mirror: 'yes', cornice: 'yes', front: 'shaker', handles: 'knob' }, parts: { body: wood(WALNUT), fronts: wood(WALNUT) } },
  'dressing-table': { type: 'dressing' },
  'chest-of-drawers': { type: 'drawers', options: { legs: 'tapered' } },
  bookshelf: { type: 'shelf' },
  'open-rack': { type: 'rack' },
  sideboard: { type: 'cabinet', options: { front: 'cane' } },
  showcase: { type: 'showcase', parts: { body: wood(WALNUT), fronts: wood(WALNUT) } },
  'arc-lamp': { type: 'floorlamp', options: { style: 'arc' } },
  'table-lamp': { type: 'tablelamp' },
  'hanging-lamp': { type: 'pendant' },
  'ceiling-fan': { type: 'fan' },
  'air-conditioner': { type: 'ac' },
  'round-rug': { type: 'rug', options: { shape: 'round', pattern: 'jute', fringe: 'no' }, parts: { rug: { material: 'rug', color: '#c9a36b' } } },
  'cream-rug': { type: 'rug', options: { pattern: 'diamonds' }, parts: { rug: { material: 'rug', color: '#ece4d4' } } },
  curtains: { type: 'curtain' },
  'round-mirror': { type: 'mirror', options: { shape: 'round', standing: 'no' } },
  vase: { type: 'vase' },
  basket: { type: 'basket' },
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
