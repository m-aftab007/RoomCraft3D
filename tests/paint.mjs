// The patterns of wood, cloth, floors and rugs: can they be painted beside
// the page, do they repeat without a seam, and is nothing painted twice?
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { createServer } from 'vite'

// A worker loads src/paint (see paintWorker.jsx). One import from outside of
// it could make that worker load the whole 3D library.
const folder = new URL('../src/paint/', import.meta.url)
for (const file of readdirSync(folder)) {
  const code = readFileSync(new URL(file, folder), 'utf8')
  for (const [, from] of code.matchAll(/from '([^']+)'/g)) assert.match(from, /^\.\/\w+\.jsx$/, `${file} imports ${from}`)
}

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' })
const load = (path) => server.ssrLoadModule(path)
try {
  const { default: paint, hand, isPainted, keyOf } = await load('/src/paint/paint.jsx')
  const { default: patterns, sizes } = await load('/src/paint/patterns.jsx')
  const { default: paintAhead, arePainted } = await load('/src/paint/paintAhead.jsx')

  // every pattern has a size in metres and four numbers for each pixel, and
  // it is painted only once
  for (const name of Object.keys(patterns)) {
    const { width, height, colors, bumps } = paint(name)
    assert.equal(sizes[name].length, 2, name)
    assert.equal(colors.length, width * height * 4, name)
    if (bumps) assert.equal(bumps.length, colors.length, name)
    assert.equal(paint(name).colors, colors, name)
  }

  // They are repeated, so the last column goes on in the first one: the step
  // between those two is no larger than the steps inside the pattern
  for (const name of ['wood', 'cloth', 'smoothCloth', 'marble', 'stone']) {
    const { width, height, colors } = paint(name)
    const step = (x) => {
      let sum = 0
      for (let y = 0; y < height; y++) sum += Math.abs(colors[(y * width + x) * 4] - colors[(y * width + ((x + 1) % width)) * 4])
      return sum / height
    }
    const inside = Array.from({ length: width - 1 }, (_, x) => step(x))
    assert.ok(step(width - 1) <= Math.max(...inside), `${name} has a seam`)
  }

  // a rug is as large as asked, and the one a worker has painted is used once
  const details = { pattern: 'persian', width: 2, depth: 1, colors: ['#7a2a24', '#efe6d4', '#1f3a4d'] }
  const rug = paint('rug', details)
  assert.deepEqual([rug.width, rug.height], [600, 300])
  hand(keyOf('rug', details), details, rug)
  assert.ok(isPainted(keyOf('rug', details)))
  assert.equal(paint('rug', details), rug)
  assert.ok(!isPainted(keyOf('rug', details)))

  // where there are no workers, as here, nobody is kept waiting for them
  await paintAhead([['wood'], ['rug', details]])
  assert.ok(arePainted([['rug', details]]))
} finally {
  await server.close()
}
