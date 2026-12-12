// Ready-made rooms: used by the start card of an empty plan (StartCard.jsx)
// and by the New project popup on My Projects (NameDialog.jsx).
//
// corners are in metres, on the 25 cm grid, going round the room. One wall
// runs from each corner to the next and from the last back to the first.

const shapes = [
  {
    id: 'rectangle',
    label: 'Rectangle',
    size: '10 × 12 m',
    corners: [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 12 },
      { x: 0, y: 12 },
    ],
  },
  {
    id: 'l-shape',
    label: 'L-shaped',
    size: '14 × 12 m',
    corners: [
      { x: 0, y: 0 },
      { x: 14, y: 0 },
      { x: 14, y: 6 },
      { x: 7, y: 6 },
      { x: 7, y: 12 },
      { x: 0, y: 12 },
    ],
  },
]

// the walls of a shape, in the room store's format
export const wallsOf = (corners) =>
  corners.map((start, i) => ({ id: crypto.randomUUID(), start, end: corners[(i + 1) % corners.length] }))

export default shapes
