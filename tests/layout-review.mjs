import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false } })
try {
  const { review } = await server.ssrLoadModule('/src/canvas/review.jsx')
  const item = { x: 1, y: 1, rotation: 0, width: 1, depth: 1 }
  const wall = { id: 1, start: { x: 0, y: 0 }, end: { x: 4, y: 0 } }
  const door = { wallId: 1, type: 'door', offset: 1, width: 1, side: 1 }
  const check = (furniture, openings = []) => review({ walls: [wall], furniture, openings })
  assert.deepEqual(check([]), [])
  assert.deepEqual(check([item, { ...item, x: 2 }]), [])
  assert.equal(check([item, { ...item, x: 2, rotation: 45 }]).length, 1)
  assert.equal(check([{ ...item, y: 0 }]).length, 1)
  assert.equal(check([item], [door]).length, 1)
  assert.deepEqual(check([item], [{ ...door, side: -1 }]), [])
  assert.deepEqual(check([item], [{ ...door, type: 'window' }]), [])
  assert.deepEqual(check([{ ...item, x: 1.9, y: 1.4 }], [door]), [])
} finally {
  await server.close()
}
