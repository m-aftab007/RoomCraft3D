// Where walk mode starts: inside the door, or in a free corner.
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' })
const load = (path) => server.ssrLoadModule(path)
try {
  const { default: startSpot } = await load('/src/canvas/startSpot.jsx')
  const near = (a, b, by = 0.01) => assert.ok(Math.abs(a - b) <= by, `${a} should be ${b}`)

  // a room of 5 by 4 metres, drawn in either direction
  const corners = [[0, 0], [5, 0], [5, 4], [0, 4]].map(([x, y]) => ({ x, y }))
  const box = (id, x, y, width, depth) => ({ id, itemId: id, x, y, width, depth, height: 0.8, rotation: 0 })
  for (const order of [corners, [...corners].reverse()]) {
    const walls = order.map((start, i) => ({ id: 'w' + i, start, end: order[(i + 1) % 4] }))
    const front = walls.find((w) => w.start.y === 4 && w.end.y === 4)
    const door = { id: 'd', type: 'door', wallId: front.id, offset: 2.5, width: 0.9, side: 1 }

    // inside the door, looking at the room
    const atDoor = startSpot({ walls, openings: [door], furniture: [] })
    near(atDoor.x, 2.5)
    near(atDoor.y, 2.85)
    near(atDoor.angle, 0)
    // something stands there: a corner, and still looking at the middle
    const wardrobe = box('wardrobe', 2.5, 2.9, 1.5, 0.6)
    const atCorner = startSpot({ walls, openings: [door], furniture: [wardrobe] })
    near(Math.abs(atCorner.x - 2.5), 1.95)
    near(Math.abs(atCorner.y - 2), 1.45)
    const forward = { x: -Math.sin(atCorner.angle), y: -Math.cos(atCorner.angle) }
    assert.ok(forward.x * (2.5 - atCorner.x) + forward.y * (2 - atCorner.y) > 2.4)
  }
  // nothing is drawn yet, or the walls are not closed: no error
  for (const walls of [[], [{ id: 'a', start: { x: 0, y: 0 }, end: { x: 3, y: 0 } }]]) {
    assert.ok(Number.isFinite(startSpot({ walls, openings: [], furniture: [] }).x))
  }
  console.log('walking: ok')
} finally {
  await server.close()
}
