// From a photo to a model: everything that works without a graphics card.
// The free 3D service is played by a small imitation, so the test needs no
// internet and uses up nobody's quota.
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' })
const load = (path) => server.ssrLoadModule(path)
try {
  const THREE = await load('three')

  // ---------- colours ----------
  const { toLab, toHex, groupColors, apart } = await load('/src/photo/lab.jsx')
  for (const color of ['#ffffff', '#101010', '#7a4f33', '#2255cc', '#e8dcc4']) {
    const back = toHex(toLab(...[1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))))
    for (const i of [1, 3, 5]) assert.ok(Math.abs(parseInt(back.slice(i, i + 2), 16) - parseInt(color.slice(i, i + 2), 16)) <= 2, `${color} became ${back}`)
  }
  const [cream, brown, wall] = [toLab(232, 220, 196), toLab(110, 72, 45), toLab(150, 170, 185)]
  const noisy = ([l, a, b], i) => [l + ((i * 7) % 9) - 4, a + ((i * 3) % 3) - 1, b + ((i * 5) % 3) - 1]
  const groups = groupColors(Array.from({ length: 900 }, (_, i) => noisy(i % 3 ? cream : brown, i)))
  assert.equal(groups.length, 2)
  assert.ok(apart(groups[0].center, cream) < 4 && groups[0].share > 0.6)

  // ---------- a photo of a chair, 100 by 140 pixels ----------
  // cream back and seat, brown frame, in front of a blue-grey wall
  const [width, height] = [100, 140]
  const what = (x, y) => {
    if (x < 20 || x >= 80 || y < 10 || y >= 130) return wall
    if (y >= 92) return x < 28 || x >= 72 ? brown : wall
    return y > 72 && y < 90 ? cream : x < 27 || x >= 73 || y < 18 ? brown : cream
  }
  const lab = Array.from({ length: width * height }, (_, p) => noisy(what(p % width, Math.floor(p / width)), p))
  const real = Uint8Array.from({ length: width * height }, (_, p) => (what(p % width, Math.floor(p / width)) === wall ? 0 : 1))
  const box = { left: 20, top: 10, right: 79, bottom: 129 }

  // the user's box still has wall in it, the second look takes it away
  const { default: separate } = await load('/src/photo/separate.jsx')
  const rough = Uint8Array.from(real, (_, p) => (p % width > 12 && p % width < 88 && p / width > 5 && p / width < 135 ? 1 : 0))
  const better = separate({ lab, width, height }, rough)
  const wrong = better.reduce((sum, value, p) => sum + (value !== real[p] ? 1 : 0), 0)
  assert.ok(wrong < width * height * 0.01, `${wrong} pixels are wrong`)

  // ---------- the clean copy ----------
  const { default: cleanCopy } = await load('/src/photo/cleanCopy.jsx')
  const { completeRecipe } = await load('/src/maker/recipe.jsx')
  const cut = { width, height, lab, inside: real, box }
  assert.equal(cleanCopy(cut, 'something nice'), null)
  const copy = cleanCopy(cut, 'chair')
  const parts = completeRecipe(copy.item.recipe).parts
  const labOf = (hex) => toLab(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)))
  assert.ok(apart(labOf(parts.seat.color), cream) < 8, `the seat is ${parts.seat.color}`)
  assert.ok(apart(labOf(parts.frame.color), brown) < 8, `the frame is ${parts.frame.color}`)
  assert.equal(parts.frame.material, 'wood')
  // what the user says is worth more than what the photo shows
  const said = completeRecipe(cleanCopy(cut, 'chair with a navy blue velvet seat').item.recipe).parts
  assert.equal(said.seat.material, 'velvet')
  assert.ok(apart(labOf(said.seat.color), cream) > 20)

  // ---------- the surface ----------
  // a cushion on a block, as one lump like the ones from the 3D service
  const { mergeGeometries, mergeVertices } = await load('three/addons/utils/BufferGeometryUtils.js')
  const plain = (geometry, y) => {
    for (const name of ['normal', 'uv']) geometry.deleteAttribute(name)
    return mergeVertices(geometry.translate(0, y, 0))
  }
  const lump = mergeGeometries([plain(new THREE.BoxGeometry(0.6, 0.5, 0.6, 12, 10, 12), -0.25), plain(new THREE.SphereGeometry(0.28, 24, 16), 0.29)])
  lump.computeBoundingBox()
  const { default: cleanShape } = await load('/src/photo/cleanShape.jsx')
  const { default: readSurface, makePatches } = await load('/src/photo/surface.jsx')
  const { default: joinShades } = await load('/src/photo/joinShades.jsx')
  const { default: dressShape } = await load('/src/photo/dressShape.jsx')
  const shape = cleanShape(lump)
  const surface = readSurface(shape)
  const { patch, patches } = makePatches(surface, 80)
  assert.ok(patch.every((p) => p >= 0 && p < patches))
  assert.ok(surface.mirror, 'left and right are the same')

  // three colours: the block is one, the ball has a sunny and a dark side
  const owner = Uint8Array.from({ length: surface.faces }, (_, f) => (surface.middles[f * 3 + 1] < 0.005 ? 0 : surface.middles[f * 3] > 0 ? 1 : 2))
  const three = [brown, [60, 10, 50], [38, 9, 34]].map((center) => ({ center, shades: [center], share: 1 / 3 }))
  const joined = joinShades({ ...surface, owner, patch, patches }, three)
  assert.equal(joined.groups.length, 2, 'light and shade are one material')
  const looks = [{ name: 'Frame', material: 'wood', color: '#6e482d' }, { name: 'Cover', material: 'linen', color: '#d8b04a' }]
  const piece = dressShape(shape, joined.surface, looks, 0.8)
  assert.deepEqual(piece.children.map(({ name }) => name), ['Frame', 'Cover'])
  const size = new THREE.Box3().setFromObject(piece)
  assert.ok(Math.abs(size.max.y - size.min.y - 0.8) < 0.02 && Math.abs(size.min.y) < 0.02, 'it stands on the floor and is 80 cm high')
  for (const { geometry } of piece.children) for (const name of ['position', 'normal', 'uv', 'color']) assert.ok(geometry.attributes[name].array.every(Number.isFinite), name)

  // ---------- the 3D service ----------
  const { default: toShape } = await load('/src/photo/toShape.jsx')
  const service = (end) => {
    const asked = []
    globalThis.fetch = async (url, options = {}) => {
      asked.push(url.replace(/^https:\/\/[^/]+/, '').replace(/session_hash=.*/, 'session_hash'))
      if (url.endsWith('/config')) return Response.json({ dependencies: [{ id: 0, api_name: 'other' }, { id: 7, api_name: 'gen_shape' }] })
      if (url.endsWith('/upload')) return Response.json(['/tmp/a.png'])
      if (url.endsWith('/queue/join')) {
        assert.equal(JSON.parse(options.body).fn_index, 7)
        return Response.json({ event_id: 'x' })
      }
      if (url.includes('/queue/data')) {
        const lines = [{ msg: 'estimation', rank: 2 }, { msg: 'process_starts' }, end].map((one) => `data: ${JSON.stringify(one)}\n\n`).join('')
        // the answer comes in pieces that do not end where a message ends
        const bytes = new TextEncoder().encode(lines)
        return new Response(new ReadableStream({ start: (out) => { for (let i = 0; i < bytes.length; i += 17) out.enqueue(bytes.slice(i, i + 17)); out.close() } }))
      }
      return new Response(new Uint8Array([1, 2, 3]))
    }
    const steps = []
    const answer = toShape(new Blob(['picture']), { signal: new AbortController().signal, onStep: (...step) => steps.push(step.filter((one) => one !== undefined).join(' ')) })
    return { answer, steps, asked }
  }
  const good = service({ msg: 'process_completed', success: true, output: { data: ['<html>', {}, '/file=/tmp/shape.glb', 'x.obj'] } })
  assert.equal((await good.answer).byteLength, 3)
  assert.deepEqual(good.steps, ['send', 'line', 'line 2', 'build', 'fetch 0'])
  assert.equal(good.asked.at(-1), '/file=/tmp/shape.glb')
  await assert.rejects(service({ msg: 'process_completed', success: false, output: { error: 'You have exceeded your GPU quota (60s requested vs. 12s left).' } }).answer, /only a few models a day/)
  await assert.rejects(service({ msg: 'process_completed', success: false, output: { error: null } }).answer, /did not answer as expected/)
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch') }
  await assert.rejects(toShape(new Blob([]), { signal: new AbortController().signal, onStep() {} }), /cannot be reached/)
  console.log('photo: ok')
} finally {
  await server.close()
}
