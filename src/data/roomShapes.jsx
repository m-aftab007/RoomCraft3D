// Ready-made rooms: used by the start card of an empty plan (StartCard.jsx)
// and by the New project popup on My Projects (NameDialog.jsx).
//
// corners are written in feet and stored in metres, going round the room.
// One wall runs from each corner to the next and from the last back to the
// first. snap() puts them on exactly the same grid points a mouse click
// would, so walls drawn later join these corners.

import { snap } from '../canvas/geometry.jsx'
import { feet } from '../lib/units.jsx'

const at = (x, y) => ({ x: snap(feet(x)), y: snap(feet(y)) })

const shapes = [
  {
    id: 'rectangle',
    label: 'Rectangle',
    size: '12 × 10 ft',
    corners: [at(0, 0), at(12, 0), at(12, 10), at(0, 10)],
  },
  {
    id: 'l-shape',
    label: 'L-shaped',
    size: '20 × 16 ft',
    corners: [at(0, 0), at(20, 0), at(20, 8), at(10, 8), at(10, 16), at(0, 16)],
  },
]

// the walls of a shape, in the room store's format
export const wallsOf = (corners) =>
  corners.map((start, i) => ({ id: crypto.randomUUID(), start, end: corners[(i + 1) % corners.length] }))

export default shapes
