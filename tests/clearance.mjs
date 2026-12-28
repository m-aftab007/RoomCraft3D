// The free space around a piece: is it measured to what is really in the
// way, and from the real outline of the piece?
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' })
const load = (path) => server.ssrLoadModule(path)
try {
  const { gaps, hitsAny, obstacles } = await load('/src/canvas/clearance.jsx')
  const { wallBands } = await load('/src/canvas/wallSides.jsx')
  const { default: previewRoom, sofa: previewSofa } = await load('/src/data/previewRoom.jsx')

  // a room of 5 by 4 metres
  const corners = [[0, 0], [5, 0], [5, 4], [0, 4]].map(([x, y]) => ({ x, y }))
  const bands = wallBands(corners.map((start, i) => ({ id: 'w' + i, start, end: corners[(i + 1) % 4] })))
  const box = (id, x, y, width, depth, more) => ({ id, itemId: id, x, y, width, depth, height: 0.8, rotation: 0, ...more })
  // the free space on each side of a piece, in centimetres: { back, right, front, left }
  const around = (piece, ...others) => {
    const free = {}
    for (const { from, to, length } of gaps(piece, bands, [piece, ...others])) {
      const [x, y] = [to.x - from.x, to.y - from.y]
      assert.ok(Math.abs(Math.hypot(x, y) - length) < 1e-9)
      free[Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'front' : 'back'] = Math.round(length * 100)
    }
    return free
  }

  // in the middle of an empty room: to the inside of all four walls
  const sofa = box('sofa', 2.5, 1.5, 2, 1)
  assert.deepEqual(around(sofa), { back: 100, right: 150, front: 200, left: 150 })

  // right against the wall there is no space, and it is not measured through it
  assert.deepEqual(around({ ...sofa, y: 0.5 }), { right: 150, front: 300, left: 150 })
  assert.deepEqual(around({ ...sofa, x: 1, y: 0.5 }), { right: 300, front: 300 })

  // to the next piece, also when that one stands a little to one side
  assert.equal(around(sofa, box('table', 3.1, 2.7, 0.8, 0.4)).front, 50)
  assert.equal(around(sofa, box('table', 4.6, 2.7, 0.8, 0.4)).front, 200)

  // a rug, a curtain and a lamp under the ceiling are not in the way
  const rug = box('rug', 2.5, 2.4, 2.4, 1.6, { height: 0.02 })
  assert.deepEqual(around(sofa, rug, box('curtains', 2.5, 0.1, 2, 0.14, { lift: 0.9 }), box('ceiling-fan', 2.5, 3, 1.3, 1.3, { lift: 2.6 })), around(sofa))
  // a rug itself is measured to the walls, whatever stands on it or beside it
  assert.deepEqual(around(rug, sofa, box('table', 0.6, 2.4, 0.5, 0.5)), { back: 160, right: 130, front: 80, left: 130 })

  // a round table, from its round edge: beside its middle there is more space
  const round = box('coffee', 2.5, 2.6, 1, 1, { recipe: { type: 'coffee', options: { shape: 'round' } } })
  assert.deepEqual(around(round, sofa), { back: 10, right: 200, front: 90, left: 200 })
  assert.equal(around(round, box('stool', 3.4, 2.95, 0.4, 0.1)).right, 37) // 0.7 m less 0.33 m, half of what the table is wide there

  // the front of a turned piece is still its front
  assert.deepEqual(around({ ...sofa, rotation: 90 }), { back: 50, right: 200, front: 150, left: 200 })
  const turned = gaps({ ...sofa, rotation: 45 }, bands, [])
  assert.equal(turned.length, 4)

  // something it stands in is red, and not measured to
  const inside = box('chair', 3.3, 1.6, 0.6, 0.6)
  assert.ok(hitsAny(sofa, obstacles(sofa, bands, [sofa, inside])))
  assert.equal(around(sofa, inside).right, 150)

  // the room on the landing page: everything stands free, and the sofa fits
  const all = [...previewRoom.furniture, previewSofa]
  const walls = wallBands(previewRoom.walls)
  for (const piece of all) assert.ok(!hitsAny(piece, obstacles(piece, walls, all)), `${piece.name} stands in something`)
  assert.equal(gaps(previewSofa, walls, all).length, 3)

  console.log('clearance: all good')
} finally {
  await server.close()
}
