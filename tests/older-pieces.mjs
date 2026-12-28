// Rooms saved before some models were turned the right way round: do their
// pieces still stand and face as they were left?
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' })
try {
  const { default: olderPieces } = await server.ssrLoadModule('/src/data/olderPieces.jsx')
  // which way the model itself ends up facing (3D turns the other way than the plan)
  const faces = ({ turn = 0, rotation }) => (((turn - rotation) % 360) + 360) % 360

  const chair = { itemId: 'wooden-chair', model: 'modern-chair', width: 0.57, depth: 0.54, rotation: 270 }
  const shelves = { itemId: 'display-shelves', model: 'wooden-display-shelves-01', width: 0.37, depth: 1.08, rotation: 30 }
  const [newChair, newShelves] = olderPieces([chair, shelves])
  assert.equal(faces(newChair), faces(chair))
  assert.equal(faces(newShelves), faces(shelves))
  assert.deepEqual([newChair.width, newChair.depth], [0.57, 0.54])
  assert.deepEqual([newShelves.width, newShelves.depth], [1.08, 0.37])

  // the chair that stood a little askew is straightened where it is
  const tub = { itemId: 'tub-chair', model: 'muwanga-snow-white-soft-sofa', width: 0.9, depth: 0.74, rotation: 90 }
  assert.deepEqual(olderPieces([tub]), [{ ...tub, turn: -10.75 }])

  // opened a second time nothing changes, and other pieces are left alone
  assert.deepEqual(olderPieces([newChair, newShelves]), [newChair, newShelves])
  const others = [{ itemId: 'stool', model: 'wooden-stool-01', rotation: 10 }, { itemId: 'made', recipe: {}, rotation: 0 }]
  assert.deepEqual(olderPieces(others), others)
  assert.deepEqual(olderPieces(undefined), [])
} finally {
  await server.close()
}
