// Furniture that is put into the 3D view: does it keep out of walls and other
// pieces, and do pictures hang the right way round?
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' })
const load = (path) => server.ssrLoadModule(path)
try {
  const { beforeWall, freeSpot, slide, wallSpot } = await load('/src/canvas/placing.jsx')
  const { hitsAny, obstacles } = await load('/src/canvas/clearance.jsx')
  const { wallBands } = await load('/src/canvas/wallSides.jsx')
  const near = (a, b, by = 0.025) => assert.ok(Math.abs(a - b) <= by, `${a} should be ${b}`)

  // a room of 5 by 4 metres with a cupboard in the middle
  const corners = [[0, 0], [5, 0], [5, 4], [0, 4]].map(([x, y]) => ({ x, y }))
  const box = (id, x, y, width, depth) => ({ id, itemId: id, x, y, width, depth, height: 0.8, rotation: 0 })
  const cupboard = box('cupboard', 2.5, 2, 1, 1)
  const sofa = box('sofa', 0, 0, 2, 0.8)

  for (const order of [corners, [...corners].reverse()]) {
    const walls = order.map((start, i) => ({ id: 'w' + i, start, end: order[(i + 1) % 4] }))
    const shapes = obstacles(sofa, wallBands(walls), [cupboard])

    // free floor: exactly there
    assert.deepEqual(freeSpot(sofa, shapes, { x: 1.5, y: 0.8 }), { x: 1.5, y: 0.8 })
    // the mouse is on the wall at the back: right against it, inside the room
    const back = freeSpot(sofa, shapes, { x: 1.5, y: 0 })
    near(back.x, 1.5)
    near(back.y, 0.4)
    // on the cupboard: beside it, and never in anything
    const beside = freeSpot(sofa, shapes, { x: 2.5, y: 1.7 })
    assert.ok(!hitsAny({ ...sofa, ...beside }, shapes))
    near(beside.y, 1.1)
    // a sofa stands at the wall: in front of it, not in the garden behind
    const other = { ...sofa, id: 'other', x: 1.5, y: 0.4 }
    const crowded = obstacles(sofa, wallBands(walls), [other])
    const front = freeSpot(sofa, crowded, { x: 1.5, y: 0.05 }, walls)
    near(front.x, 1.5, 0.15)
    near(front.y, 1.2)
    // on top of a wall, seen from anywhere: in front of it, in the room
    for (const from of [{ x: 2.5, y: 9 }, { x: 2.5, y: -9 }]) {
      const at = beforeWall({ x: 2, y: -0.08 }, walls.find((w) => w.start.y === 0 && w.end.y === 0), walls, from)
      near(at.x, 2, 1e-9)
      near(at.y, 0.05, 1e-9)
    }
    // pushed over the floor it stops at the cupboard instead of jumping over it
    const stopped = slide(sofa, shapes, { x: 2.5, y: 0.8 }, { x: 2.5, y: 3.4 })
    near(stopped.y, 1.1)

    // a picture hangs on the wall that is nearest, with its front to the room
    const picture = { ...box('picture', 0, 0, 0.75, 0.08), lift: 1.3 }
    for (const [point, x, y, rotation] of [
      [{ x: 2, y: 0.3 }, 2, 0.04, 0],
      [{ x: 4.8, y: 2 }, 4.96, 2, 90],
      [{ x: 2, y: 3.9 }, 2, 3.96, 180],
      [{ x: 2, y: -0.1 }, 2, 0.04, 0], // never on the outside
      [{ x: 0.1, y: 0.2 }, 0.04, 0.375, 270], // not over the corner
    ]) {
      const spot = wallSpot(picture, walls, point)
      near(spot.x, x, 0.001)
      near(spot.y, y, 0.001)
      assert.equal(spot.rotation, rotation)
    }
  }
  // nowhere to go
  assert.equal(freeSpot(sofa, [corners.map(({ x, y }) => ({ x: x * 9 - 20, y: y * 9 - 20 }))], { x: 0, y: 0 }), null)
  assert.equal(wallSpot(sofa, [], { x: 0, y: 0 }), null)

  // the scrolling of the landing page: there and back again, never backwards
  const { slowDrawing, LAST } = await load('/src/data/storyChapters.jsx')
  let before = -1
  for (let moment = 0; moment <= LAST; moment += 0.05) {
    const place = slowDrawing.placeOf(moment)
    assert.ok(place > before)
    near(slowDrawing.momentAt(place), moment, 1e-9)
    before = place
  }
  near(slowDrawing.placeOf(LAST), slowDrawing.length, 1e-9)
  console.log('placing: ok')
} finally {
  await server.close()
}
