// The example room: the living room on the landing page, and what the Room
// Designer shows before anything was said.
//
// The planner made it (planner/talk.jsx) from this sentence: "Living room 17
// by 14 feet, warm modern style, with a sofa, two armchairs, a round coffee
// table, a rug, a TV unit..." Only the bookshelf and the plant changed places,
// so the books can be seen. It is stored as data, so showing it does not need
// the planner. Everything is in metres, like in the room store.

const showRoom = {
  projectName: 'Living room',
  roomName: 'Living room',
  wallColor: '#efe6d8',
  floorColor: '#b98b5e',
  floorStyle: 'boards',
  walls: [
    { id: 'w1', start: { x: 0, y: 0 }, end: { x: 5.182, y: 0 } },
    { id: 'w2', start: { x: 5.182, y: 0 }, end: { x: 5.182, y: 4.267 } },
    { id: 'w3', start: { x: 5.182, y: 4.267 }, end: { x: 0, y: 4.267 } },
    { id: 'w4', start: { x: 0, y: 4.267 }, end: { x: 0, y: 0 } },
  ],
  openings: [
    { id: 'o1', type: 'door', wallId: 'w3', offset: 0.61, width: 0.914, side: 1 },
    { id: 'o2', type: 'window', wallId: 'w1', offset: 2.591, width: 1.372, side: 1 },
    { id: 'o3', type: 'window', wallId: 'w4', offset: 2.134, width: 1.28, side: 1 },
  ],
  furniture: [
    { id: 'p1', itemId: 'made-sofa', name: 'Beige sofa', width: 2.3, depth: 0.92, height: 0.84, x: 2.432, y: 0.497, rotation: 0, recipe: { type: 'sofa', options: { arms: 'round' }, parts: { body: { material: 'linen', color: '#cbbba0' }, pillows: { material: 'linen', color: '#9b5740' } } } },
    { id: 'p2', itemId: 'made-coffee', name: 'Walnut coffee table', width: 0.85, depth: 0.85, height: 0.42, x: 2.432, y: 1.802, rotation: 0, recipe: { type: 'coffee', options: { shape: 'round' }, parts: { top: { material: 'wood', color: '#8a5f41' } } } },
    { id: 'p3', itemId: 'made-rug', name: 'Brown Persian rug', width: 2.6, depth: 2.1, height: 0.012, x: 2.432, y: 1.802, rotation: 0, recipe: { type: 'rug', parts: { rug: { material: 'rug', color: '#8f3b2a', color2: '#ead9b8', color3: '#2f4a4f' } } } },
    { id: 'p4', itemId: 'made-side', name: 'Walnut side table', width: 0.46, depth: 0.46, height: 0.54, x: 3.842, y: 0.327, rotation: 0, recipe: { type: 'side', parts: { top: { material: 'wood', color: '#8a5f41' } } } },
    { id: 'p5', itemId: 'made-floorlamp', name: 'Floor lamp', width: 0.46, depth: 0.46, height: 1.55, x: 1.002, y: 0.317, rotation: 0, recipe: { type: 'floorlamp' } },
    { id: 'p6', itemId: 'made-armchair', name: 'Terracotta velvet armchair', width: 0.88, depth: 0.88, height: 0.86, x: 1.067, y: 1.882, rotation: 292, recipe: { type: 'armchair', parts: { body: { material: 'velvet', color: '#9a5238' } } } },
    { id: 'p7', itemId: 'made-armchair', name: 'Terracotta velvet armchair', width: 0.88, depth: 0.88, height: 0.86, x: 3.797, y: 1.882, rotation: 68, recipe: { type: 'armchair', parts: { body: { material: 'velvet', color: '#9a5238' } } } },
    { id: 'p8', itemId: 'made-tvunit', name: 'Walnut TV unit', width: 1.8, depth: 0.4, height: 0.5, x: 2.432, y: 4.067, rotation: 180, recipe: { type: 'tvunit', options: { front: 'fluted', handles: 'knob' }, parts: { body: { material: 'wood', color: '#8a5f41' }, legs: { material: 'wood', color: '#8a5f41' } } } },
    { id: 'p9', itemId: 'made-tv', name: 'TV', width: 1.45, depth: 0.24, height: 0.86, x: 2.432, y: 4.067, rotation: 180, lift: 0.5, recipe: { type: 'tv' } },
    { id: 'p10', itemId: 'made-shelf', name: 'Walnut bookshelf', width: 1, depth: 0.32, height: 1.85, x: 4.662, y: 0.165, rotation: 0, recipe: { type: 'shelf', options: { front: 'fluted', handles: 'knob' }, parts: { body: { material: 'wood', color: '#8a5f41' }, legs: { material: 'wood', color: '#8a5f41' } } } },
    { id: 'p11', itemId: 'made-plant', name: 'Plant', width: 0.6, depth: 0.6, height: 1.4, x: 0.42, y: 3.85, rotation: 0, recipe: { type: 'plant', parts: { pot: { material: 'ceramic', color: '#d9cdb8' } } } },
    { id: 'p12', itemId: 'made-curtain', name: 'Beige curtains', width: 1.772, depth: 0.14, height: 1.64, x: 2.591, y: 0.074, rotation: 0, lift: 0.88, recipe: { type: 'curtain', parts: { cloth: { material: 'linen', color: '#d9cbb3' } } } },
    { id: 'p13', itemId: 'made-curtain', name: 'Beige curtains', width: 1.68, depth: 0.14, height: 2.5, x: 0.074, y: 2.134, rotation: 270, lift: 0.02, recipe: { type: 'curtain', parts: { cloth: { material: 'linen', color: '#d9cbb3' } } } },
    { id: 'p14', itemId: 'made-picture', name: 'Picture', width: 0.6, depth: 0.04, height: 0.8, x: 5.158, y: 2.134, rotation: 90, lift: 1.25, recipe: { type: 'picture', parts: { frame: { material: 'wood', color: '#8a5f41' } } } },
    { id: 'p15', itemId: 'made-picture', name: 'Picture', width: 0.6, depth: 0.04, height: 0.8, x: 0.024, y: 0.647, rotation: 270, lift: 1.25, recipe: { type: 'picture', parts: { frame: { material: 'wood', color: '#8a5f41' } } } },
    { id: 'p16', itemId: 'made-fan', name: 'Walnut ceiling fan', width: 1.3, depth: 1.3, height: 0.45, x: 2.591, y: 2.134, rotation: 0, lift: 2.598, recipe: { type: 'fan', parts: { blades: { material: 'wood', color: '#8a5f41' } } } },
  ],
}

// The same room in another style: only what it is made of is different, every
// piece stays where it is. The landing page changes from one to the other.
const brass = { material: 'metal', color: '#c9a45c' }
const oak = { material: 'wood', color: '#6e4b34' }
const restyled = {
  sofa: { body: { material: 'leather', color: '#a4602f' }, pillows: { material: 'linen', color: '#e9dfca' } },
  armchair: { body: { material: 'boucle', color: '#ece4d4' } },
  coffee: { top: { material: 'marble', color: '#f1eee8' }, base: brass },
  side: { top: { material: 'marble', color: '#f1eee8' }, base: brass },
  rug: { rug: { material: 'rug', color: '#e6dcc6', color2: '#2f5a4b', color3: '#b98f4e' } },
  tvunit: { body: oak, legs: brass, handles: brass },
  shelf: { body: oak, legs: brass, handles: brass },
  curtain: { cloth: { material: 'linen', color: '#efe8da' } },
  plant: { pot: { material: 'metal', color: '#c9a45c' } },
  picture: { frame: brass },
  floorlamp: { base: brass },
  fan: { blades: oak },
}

export const showRoomToo = {
  ...showRoom,
  wallColor: '#3f6c5c',
  floorColor: '#8a6a4c',
  floorStyle: 'herringbone',
  furniture: showRoom.furniture.map((piece) => {
    const { type, options, parts } = piece.recipe
    return { ...piece, recipe: { type, options, parts: { ...parts, ...restyled[type] } } }
  }),
}

export default showRoom
