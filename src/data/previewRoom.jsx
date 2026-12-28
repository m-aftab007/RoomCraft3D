// The living room in the small editor window of the landing page
// (landing/EditorPreview.jsx), and the sofa that is shown in it.
//
// Its walls are those of the example room. Every piece is from the library:
// the library's pictures are ready-made files, so the plan can be drawn
// without Three.js.

import catalogue from './furniture.jsx'
import showRoom from './showRoom.jsx'

const items = catalogue.flatMap((group) => group.items)

// a piece of the library, standing in the room
export const fromLibrary = (itemId, x, y, rotation = 0, more) => ({ ...items.find((item) => item.id === itemId), itemId, x, y, rotation, ...more })

export const sofa = fromLibrary('velvet-sofa', 2.43, 0.46)

// What the sofa can be made of. The first one is how it is in the library.
// The pictures of the others are made by tools/makeLanding.jsx.
export const fabrics = [
  { name: 'Emerald velvet', body: { material: 'velvet', color: '#1f5b4c' }, pillows: '#e2d6c0' },
  { name: 'Midnight velvet', body: { material: 'velvet', color: '#28486b' }, pillows: '#d9b06a' },
  { name: 'Terracotta velvet', body: { material: 'velvet', color: '#a4553a' }, pillows: '#eadfcb' },
  { name: 'Natural linen', body: { material: 'linen', color: '#d8ccb6' }, pillows: '#2f6a57' },
]

// the room without its sofa
const previewRoom = {
  ...showRoom,
  furniture: [
    fromLibrary('cream-rug', 2.43, 1.95),
    fromLibrary('marble-coffee-table', 2.43, 1.95),
    fromLibrary('tub-chair', 0.8, 2.05, 285),
    fromLibrary('cane-armchair', 4.15, 2.05, 75),
    fromLibrary('floor-lamp', 0.36, 0.36),
    fromLibrary('bookshelf', 4.65, 0.17),
    fromLibrary('tv-unit', 2.43, 4.06, 180),
    fromLibrary('tv', 2.43, 4.06, 180),
    fromLibrary('tall-plant', 0.4, 3.82),
    fromLibrary('curtains', 2.591, 0.075, 0, { lift: 0.88, height: 1.64 }),
  ],
}

export default previewRoom
