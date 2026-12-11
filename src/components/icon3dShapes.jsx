// The drawings behind Icon3D: seven glossy isometric icons for the
// sidebar, in the brand's colours (blue for the building, amber for
// furniture and the hand, pale blue for the pointer).
//
// Idea and first designs from a "3D navbar icons" sketch. They are
// redrawn here so they all share one viewpoint, the same isometric angle
// as the logo and the landing page animation.
//
// The 3D icons are made of boxes in a little 3D world (x, y on the floor,
// z up), projected the same way as the landing animation and then scaled
// to fit the 48 x 48 icon. The pointer and the hand are flat shapes with
// a darker copy behind them, which makes them look thick. The door and
// the window are drawn from the front (the design that was liked best),
// in the same colours.
//
// Each shape:  points  "x,y x,y ..." in the 48 x 48 box, or
//              path / rect / circle, drawn directly in the box
//              fill    its colour
//              detail  true for fine lines that are left out at small
//                      sizes, where they would only blur

// ---- colours: the top of a box is the lightest, the side facing
// down-right (+x) the darkest, like light coming from the top left ----
const BLUE = { top: '#bfdbfe', left: '#3b82f6', right: '#1d4ed8' }
const AMBER = { top: '#fde68a', left: '#f59e0b', right: '#b45309' }
const CREAM = { top: '#fef3c7', left: '#fde68a', right: '#f59e0b' }
const GLASS = '#7dd3fc'
const WOOD = '#d97706'

// isometric projection, before scaling (see roomDrawingMath for the angles)
const project = ([x, y, z]) => [(x - y) * 0.866, (x + y) * 0.5 - z]

// A box: its top and the two sides that face the viewer.
// x, y, z = the back bottom corner; w along x, d along y, h up.
const box = (x, y, z, w, d, h, colour) => [
  // the side facing down-left (+y)
  { world: [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], fill: colour.left },
  // the side facing down-right (+x)
  { world: [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], fill: colour.right },
  { world: [[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], fill: colour.top },
  // the shine along the top's front edge
  { world: [[x, y + d, z + h], [x + w, y + d, z + h]], line: '#ffffff', opacity: 0.7, detail: true },
]

// a flat panel on the +y side of a wall (a door, a window), from a to b
// along x, between heights z0 and z1
const panel = (y, a, b, z0, z1, fill) => ({
  world: [[a, y, z0], [b, y, z0], [b, y, z1], [a, y, z1]],
  fill,
})
const line = (from, to, colour, opacity = 1, detail = true) => ({ world: [from, to], line: colour, opacity, detail })

// The 3D icons, back to front (later shapes are drawn over earlier ones)
const worlds = {
  // a block of wall with brick lines
  wall: [
    ...box(0, 0, 0, 3, 0.8, 1.7, BLUE),
    line([0, 0.8, 0.57], [3, 0.8, 0.57], '#dbeafe', 0.6),
    line([0, 0.8, 1.13], [3, 0.8, 1.13], '#dbeafe', 0.6),
    line([1, 0.8, 0], [1, 0.8, 0.57], '#dbeafe', 0.6),
    line([2, 0.8, 0], [2, 0.8, 0.57], '#dbeafe', 0.6),
    line([1.5, 0.8, 0.57], [1.5, 0.8, 1.13], '#dbeafe', 0.6),
    line([0.5, 0.8, 1.13], [0.5, 0.8, 1.7], '#dbeafe', 0.6),
    line([2.5, 0.8, 1.13], [2.5, 0.8, 1.7], '#dbeafe', 0.6),
  ],
  // a little house: cream walls, a blue roof, a door and a window
  structure: [
    ...box(0, 0, 0, 2.2, 2, 1.3, CREAM),
    panel(2, 0.8, 1.4, 0, 0.9, '#2563eb'),
    { world: [[2.2, 0.55, 0.55], [2.2, 1.25, 0.55], [2.2, 1.25, 1.0], [2.2, 0.55, 1.0]], fill: GLASS },
    // the back half of the roof, then the end of the roof, then the front half
    { world: [[-0.15, -0.15, 1.3], [2.35, -0.15, 1.3], [2.35, 1, 2.25], [-0.15, 1, 2.25]], fill: BLUE.right },
    { world: [[2.2, 0, 1.3], [2.2, 2, 1.3], [2.2, 1, 2.1]], fill: CREAM.right },
    { world: [[-0.15, 2.15, 1.3], [2.35, 2.15, 1.3], [2.35, 1, 2.25], [-0.15, 1, 2.25]], fill: BLUE.left },
    line([-0.15, 1, 2.25], [2.35, 1, 2.25], '#dbeafe', 0.9),
  ],
  // a sofa: the back, the far arm, the seat, the near arm
  furniture: [
    ...box(0, 0, 0, 2.6, 0.35, 1.05, AMBER),
    ...box(0, 0, 0, 0.35, 1.1, 0.7, AMBER),
    ...box(0.35, 0.35, 0, 1.9, 0.75, 0.45, CREAM),
    // a line between the two seat cushions
    line([1.3, 0.35, 0.45], [1.3, 1.1, 0.45], AMBER.right, 0.7),
    ...box(2.25, 0, 0, 0.35, 1.1, 0.7, AMBER),
  ],
}

// Turn each 3D icon into 48 x 48 drawing coordinates: project, then scale
// and centre so the icon fills the box with a little room around it.
const fit = (shapes) => {
  const flat = shapes.map(({ world, ...rest }) => ({ ...rest, flat: world.map(project) }))
  const all = flat.flatMap((shape) => shape.flat)
  const minX = Math.min(...all.map((p) => p[0]))
  const maxX = Math.max(...all.map((p) => p[0]))
  const minY = Math.min(...all.map((p) => p[1]))
  const maxY = Math.max(...all.map((p) => p[1]))
  const scale = 40 / Math.max(maxX - minX, maxY - minY)
  const offsetX = 24 - ((minX + maxX) / 2) * scale
  const offsetY = 24 - ((minY + maxY) / 2) * scale
  return flat.map(({ flat: points, ...rest }) => ({
    ...rest,
    points: points.map(([x, y]) => `${(x * scale + offsetX).toFixed(2)},${(y * scale + offsetY).toFixed(2)}`).join(' '),
  }))
}

const shapes = Object.fromEntries(Object.entries(worlds).map(([name, list]) => [name, fit(list)]))

// A wooden door seen from the front, standing in a dark blue frame,
// with its edge showing on the right as it opens towards you
shapes.door = [
  { rect: { x: 9, y: 4, width: 30, height: 40, rx: 3 }, fill: '#1e3a8a' },
  // the door's edge, which makes it look open a little
  { path: 'M33 8l5-3v37l-5 3z', fill: '#b45309' },
  { rect: { x: 11, y: 7, width: 22, height: 37, rx: 2 }, fill: WOOD, stroke: '#fde68a' },
  // light on the upper panel, shade on the lower one
  { rect: { x: 14.5, y: 11, width: 15, height: 11, rx: 1.5 }, fill: '#ffffff', opacity: 0.3, detail: true },
  { rect: { x: 14.5, y: 26, width: 15, height: 13, rx: 1.5 }, fill: '#000000', opacity: 0.15, detail: true },
  { circle: { cx: 29, cy: 27, r: 2.2 }, fill: '#fef08a', stroke: '#92400e' },
]

// A four-pane window seen from the front, with a sill below
shapes.window = [
  { rect: { x: 6, y: 5, width: 36, height: 36, rx: 4 }, fill: BLUE.left },
  // the frame's lighter top half, for a rounded, glossy look
  { rect: { x: 6, y: 5, width: 36, height: 18, rx: 4 }, fill: '#ffffff', opacity: 0.15, detail: true },
  { rect: { x: 10, y: 9, width: 13, height: 13, rx: 1.5 }, fill: GLASS, stroke: '#1e3a8a' },
  { rect: { x: 25, y: 9, width: 13, height: 13, rx: 1.5 }, fill: GLASS, stroke: '#1e3a8a' },
  { rect: { x: 10, y: 24, width: 13, height: 13, rx: 1.5 }, fill: '#38bdf8', stroke: '#1e3a8a' },
  { rect: { x: 25, y: 24, width: 13, height: 13, rx: 1.5 }, fill: '#38bdf8', stroke: '#1e3a8a' },
  // the reflections
  { path: 'M11 21l11-11M26 21l11-11', line: '#ffffff', opacity: 0.7, detail: true },
  { rect: { x: 4, y: 40, width: 40, height: 5, rx: 2.5 }, fill: BLUE.right },
]

// The flat icons, drawn directly in the 48 x 48 box.
// A darker copy is moved down-right behind each one, as its thickness.
const ARROW = 'M13 5v32l8-7 5 12 6-3-5-11 11-1z'
shapes.select = [
  { path: ARROW, fill: '#1e40af', shift: true },
  { path: ARROW, fill: '#e0f2fe', stroke: '#2563eb' },
  { path: 'M15.5 11v17l5-4.5z', fill: '#ffffff', opacity: 0.7, detail: true },
]

// The hand is drawn in pieces, back to front: the four fingers, the thumb
// (a finger turned 35 degrees), then the palm over the fingers' roots.
const FINGERS = [
  'M12.5 11.5a2.5 2.5 0 0 1 5 0v17h-5z',
  'M18.5 7.5a2.5 2.5 0 0 1 5 0v21h-5z',
  'M24.5 8.5a2.5 2.5 0 0 1 5 0v20h-5z',
  'M30.5 12.5a2.5 2.5 0 0 1 5 0v16h-5z',
]
const THUMB = { path: 'M7.25 24h8.5a2.75 2.75 0 0 1 0 5.5h-8.5a2.75 2.75 0 0 1 0-5.5z', turn: 'rotate(35 11 27)' }
const PALM = 'M12 26a10 10 0 0 1 10-10h6a10 10 0 0 1 10 10v6a10 10 0 0 1-10 10h-6a10 10 0 0 1-10-10z'
const HAND_PARTS = [...FINGERS.map((path) => ({ path })), THUMB, { path: PALM }]
shapes.hand = [
  // the thickness: every part in a darker colour, moved down-right
  ...HAND_PARTS.map((part) => ({ ...part, fill: '#92400e', shift: true })),
  ...HAND_PARTS.map((part) => ({ ...part, fill: '#fbbf24', stroke: '#b45309' })),
  { path: 'M16 31c0 5 4 8 9 8', line: '#fff7d6', opacity: 0.8, detail: true },
]

// Undo: a thick glossy arrow that points left and curves back down on
// the right. It is built from a wide line (the curve) and a triangle (the
// head): first a dark copy moved down-right for the thickness, then a
// darker blue edge, the light blue arrow, and a shine along its top.
const UNDO_CURVE = 'M14 19h15a10 10 0 0 1 0 20h-9'
const UNDO_HEAD = 'M4 19l13-10.5v21z'
const undo = (turn) => [
  { path: UNDO_CURVE, line: '#1e3a8a', width: 8.5, shift: true, turn },
  { path: UNDO_HEAD, fill: '#1e3a8a', shift: true, turn },
  { path: UNDO_CURVE, line: '#1d4ed8', width: 8.5, turn },
  { path: UNDO_CURVE, line: '#60a5fa', width: 5.5, turn },
  { path: UNDO_HEAD, fill: '#60a5fa', stroke: '#1d4ed8', turn },
  { path: 'M17 17.5h12', line: '#ffffff', opacity: 0.75, width: 1.5, detail: true, turn },
  { path: 'M8 18.5l7-5.5', line: '#ffffff', opacity: 0.75, width: 1.5, detail: true, turn },
]
shapes.undo = undo()
// redo is undo seen in a mirror
shapes.redo = undo('scale(-1 1) translate(-48 0)')

// The button that hides the sidebar: a panel with a list on the left and
// a darker strip on the right with an arrow pointing left, "put it away"
shapes.hidePanel = [
  { rect: { x: 4, y: 6, width: 40, height: 36, rx: 4 }, fill: BLUE.left },
  // the darker strip: rounded on the right, square where it meets the list
  { rect: { x: 30, y: 6, width: 14, height: 36, rx: 4 }, fill: BLUE.right },
  { rect: { x: 30, y: 6, width: 6, height: 36 }, fill: BLUE.right },
  // the list
  { rect: { x: 9, y: 13, width: 16, height: 3.5, rx: 1.75 }, fill: '#dbeafe' },
  { rect: { x: 9, y: 22, width: 16, height: 3.5, rx: 1.75 }, fill: '#dbeafe' },
  { rect: { x: 9, y: 31, width: 16, height: 3.5, rx: 1.75 }, fill: '#dbeafe' },
  // the arrow
  { path: 'M40 17v14l-7-7z', fill: '#e0f2fe' },
  // a lighter top half for the gloss, then the outline over everything
  { rect: { x: 4, y: 6, width: 40, height: 18, rx: 4 }, fill: '#ffffff', opacity: 0.15, detail: true },
  { rect: { x: 4.5, y: 6.5, width: 39, height: 35, rx: 3.5 }, fill: 'none', stroke: '#0b1220', opacity: 0.5 },
]

// A red pushpin, like the 📌 emoji, for the button that keeps the
// sidebar open. It is drawn standing up and then tilted 40 degrees, so
// the head leans right and the needle points down-left.
const TILT = 'rotate(40 24 24)'
shapes.pin = [
  // the steel needle, under everything else
  { path: 'M23 28h2v13l-1 3l-1-3z', fill: '#cbd5e1', stroke: '#64748b', turn: TILT },
  // the wide base, the narrow body, then the round head on top
  { path: 'M12 25a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3a3 3 0 0 1-3 3h-18a3 3 0 0 1-3-3z', fill: '#dc2626', stroke: '#7f1d1d', turn: TILT },
  { path: 'M19 13h10l-1.5 9h-7z', fill: '#ef4444', stroke: '#7f1d1d', turn: TILT },
  // shade on the body's right side
  { path: 'M24.5 13.5h4l-1.4 8h-2.6z', fill: '#7f1d1d', opacity: 0.35, turn: TILT },
  { path: 'M15 8.5a4.5 4.5 0 0 1 4.5-4.5h9a4.5 4.5 0 0 1 4.5 4.5a4.5 4.5 0 0 1-4.5 4.5h-9a4.5 4.5 0 0 1-4.5-4.5z', fill: '#f87171', stroke: '#7f1d1d', turn: TILT },
  // the shine on the head and on the base
  { path: 'M18.5 7h8', line: '#ffffff', opacity: 0.85, turn: TILT },
  { path: 'M15.5 24.5h7', line: '#ffffff', opacity: 0.6, detail: true, turn: TILT },
]

export default shapes
