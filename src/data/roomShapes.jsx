// Ready-made rooms: used by the start card of an empty plan (StartCard.jsx)
// and by the New project popup on My Projects (NameDialog.jsx).
//
// corners are in metres, on the 25 cm grid, going round the room. One wall
// runs from each corner to the next and from the last back to the first.

const shapes = [
  {
    id: 'rectangle',
    label: 'Rectangle',
    size: '5 × 4 m',
    corners: [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 5, y: 4 },
      { x: 0, y: 4 },
    ],
  },
  {
    id: 'l-shape',
    label: 'L-shaped',
    size: '6 × 5 m',
    corners: [
      { x: 0, y: 0 },
      { x: 6, y: 0 },
      { x: 6, y: 2.5 },
      { x: 3, y: 2.5 },
      { x: 3, y: 5 },
      { x: 0, y: 5 },
    ],
  },
]

// the walls of a shape, in the room store's format
export const wallsOf = (corners) =>
  corners.map((start, i) => ({ id: crypto.randomUUID(), start, end: corners[(i + 1) % corners.length] }))

export default shapes
