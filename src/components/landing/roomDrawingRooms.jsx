// The rooms the landing page animation draws, one after another.
// All sizes are in metres; (0, 0) is the middle of the picture.
//
//   floor      the corners of the room, in drawing order
//   openings   doors and windows: which wall (index of its first corner in
//              `floor`), where along the wall (from, to) and how high
//              (bottom, top). Only back walls get openings, the front
//              walls are too low to show them.
//   furniture  in the order it drops in. Two kinds:
//     piece    an item from the furniture catalogue (data/furniture.jsx)
//              that has a 3D model. x, y is its centre and facing the way
//              its front points: '+x', '-x', '+y' or '-y'. It is shown as
//              a picture of the model, made by tools/furniture-sprites.
//     box      a plain box, for things without a model (rugs, the kitchen
//              counter, the fridge): x, y = back corner, w along x,
//              d along y, h height, and a colour

const rooms = [
  {
    name: 'Living room',
    floor: [
      [-2.5, -2],
      [2.5, -2],
      [2.5, 2],
      [-2.5, 2],
    ],
    openings: [
      { wall: 0, from: 3.4, to: 4.3, bottom: 0, top: 2, kind: 'door' },
      { wall: 3, from: 1.2, to: 2.8, bottom: 1.25, top: 2.05, kind: 'window' },
    ],
    furniture: [
      { box: true, x: -1.5, y: -1.1, w: 2.2, d: 2, h: 0.02, color: '#334155' }, // rug
      { piece: 'sofa', x: -1.98, y: -0.1, facing: '+x' },
      { piece: 'coffee-table', x: -0.7, y: -0.1, facing: '+y' },
      { piece: 'armchair', x: 0.3, y: -1.5, facing: '+y' },
      { piece: 'tv-unit', x: 2.2, y: -0.1, facing: '-x' },
      { piece: 'tall-plant', x: 2.1, y: 1.55, facing: '+y' },
    ],
  },
  {
    name: 'Kitchen & dining',
    floor: [
      [-2.5, -2],
      [2.5, -2],
      [2.5, 0.5],
      [0.5, 0.5],
      [0.5, 2],
      [-2.5, 2],
    ],
    openings: [
      { wall: 0, from: 2.2, to: 3.8, bottom: 1.1, top: 1.9, kind: 'window' },
      { wall: 5, from: 0.4, to: 1.3, bottom: 0, top: 2, kind: 'door' },
    ],
    furniture: [
      { box: true, x: -1.7, y: -1.95, w: 3.6, d: 0.6, h: 0.9, color: '#e2e8f0' }, // counter
      { box: true, x: -2.45, y: -1.95, w: 0.7, d: 0.7, h: 1.8, color: '#cbd5e1' }, // fridge
      { piece: 'dining-table-white', x: -1, y: 0.6, facing: '+y' },
      { piece: 'dining-chair', x: -1.5, y: -0.25, facing: '+y' },
      { piece: 'dining-chair', x: -0.5, y: -0.25, facing: '+y' },
      { piece: 'dining-chair', x: -1.5, y: 1.45, facing: '-y' },
      { piece: 'dining-chair', x: -0.5, y: 1.45, facing: '-y' },
      { piece: 'bushy-plant', x: 2, y: 0, facing: '+y' },
    ],
  },
  {
    name: 'Bedroom',
    floor: [
      [-2, -2.2],
      [2, -2.2],
      [2, 2.2],
      [-2, 2.2],
    ],
    openings: [
      { wall: 0, from: 2.2, to: 3.2, bottom: 0.9, top: 1.9, kind: 'window' },
      { wall: 3, from: 0.2, to: 1.1, bottom: 0, top: 2, kind: 'door' },
    ],
    furniture: [
      { box: true, x: -1.2, y: 0.4, w: 1.9, d: 1.3, h: 0.02, color: '#334155' }, // rug
      { piece: 'double-bed', x: -0.55, y: -1.15, facing: '+y' },
      { box: true, x: 0.35, y: -2.1, w: 0.45, d: 0.4, h: 0.5, color: '#b45309' }, // bedside table
      { piece: 'grey-closet', x: -1.63, y: 0.25, facing: '+x' },
      { piece: 'study-desk', x: 1.6, y: 0.9, facing: '-x' },
      { piece: 'wooden-chair', x: 0.95, y: 0.9, facing: '+x' },
    ],
  },
]

// the name of a piece's picture, e.g. "sofa-px" for a sofa facing +x
export const spriteName = (item) => item.piece + '-' + item.facing.replace('+', 'p').replace('-', 'm')

export default rooms
