// Are the pieces of the furniture maker put together properly? Two faults are
// easy to miss by eye, because only some combinations of options have them:
// a base that looks out from under its table top, and parts that hang in the air.
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' })
try {
  const THREE = await server.ssrLoadModule('three')
  const { default: makePiece } = await server.ssrLoadModule('/src/maker/makePiece.jsx')
  const { default: types } = await server.ssrLoadModule('/src/maker/types.jsx')
  const { completeRecipe } = await server.ssrLoadModule('/src/maker/recipe.jsx')

  const build = (type, options, size) => {
    const piece = makePiece(completeRecipe({ type, options }), size)
    piece.updateMatrixWorld(true)
    return piece
  }
  // calls look(a, b, c, name of the part) for every triangle of a piece
  const forTriangles = (piece, look) =>
    piece.traverse((mesh) => {
      if (!mesh.isMesh) return
      const { index, attributes } = mesh.geometry
      const point = (i) => new THREE.Vector3().fromBufferAttribute(attributes.position, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld)
      for (let i = 0; i < (index || attributes.position).count; i += 3) look(point(i), point(i + 1), point(i + 2), mesh.name)
    })

  // ---------- the base of a table stays under its top ----------
  // how far a point is outside of the top, in metres
  const outside = (shape, W, D, { x, z }) => {
    if (shape === 'round' || shape === 'oval') return ((Math.hypot(x / (W / 2), z / (D / 2)) - 1) * Math.min(W, D)) / 2
    const r = shape === 'soft' ? Math.min(W, D) * 0.18 : 0.014
    const [a, b] = [Math.abs(x) - W / 2 + r, Math.abs(z) - D / 2 + r]
    return Math.hypot(Math.max(a, 0), Math.max(b, 0)) - r
  }
  for (const type of ['table', 'coffee', 'side', 'console']) {
    const { options, limits } = types[type]
    const [small, large] = limits.map(([width, depth, height]) => ({ width, depth, height }))
    for (const shape of Object.keys(options.shape)) {
      for (const base of Object.keys(options.base)) {
        for (const legs of base === 'legs' ? Object.keys(options.legs) : [undefined]) {
          for (const { width, depth, height } of [small, large]) {
            const size = { width: shape === 'round' ? depth : width, depth, height }
            let most = -1
            forTriangles(build(type, { shape, base, ...(legs && { legs }) }, size), (a, b, c, part) => {
              if (part === 'base') for (const point of [a, b, c]) most = Math.max(most, outside(shape, size.width, size.depth, point))
            })
            assert.ok(most < 0.002, `${type}, ${shape} top on ${legs || base}: the base is ${Math.round(most * 1000)} mm outside`)
          }
        }
      }
    }
  }

  // ---------- nothing hangs in the air ----------
  // The surface of the piece is filled into small cubes. Starting from the
  // ones on the floor (or at the ceiling), all of them have to be reached by
  // going from cube to cube.
  const CUBE = 0.012 // metres
  const loose = (piece) => {
    const cubes = new Map() // its key -> the name of the part
    const key = (point) => 500500500 + Math.round(point.x / CUBE) + Math.round(point.y / CUBE) * 1000 + Math.round(point.z / CUBE) * 1000000
    forTriangles(piece, (a, b, c, part) => {
      const steps = Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (CUBE * 0.9)) || 1
      for (let i = 0; i <= steps; i++) {
        for (let k = 0; k <= steps - i; k++) {
          const point = a.clone().multiplyScalar(steps - i - k).addScaledVector(b, i).addScaledVector(c, k)
          cubes.set(key(point.divideScalar(steps)), part)
        }
      }
    })
    const level = (cube) => Math.floor(cube / 1000) % 1000
    const levels = [...cubes.keys()].map(level)
    const start = types[piece.type]?.hangs ? levels.reduce((p, q) => Math.max(p, q)) : levels.reduce((p, q) => Math.min(p, q))
    const queue = [...cubes.keys()].filter((cube) => Math.abs(level(cube) - start) < 2)
    const reached = new Set(queue)
    while (queue.length) {
      const cube = queue.pop()
      for (const x of [-1, 0, 1]) {
        for (const y of [-1000, 0, 1000]) {
          for (const z of [-1000000, 0, 1000000]) {
            const next = cube + x + y + z
            if (cubes.has(next) && !reached.has(next)) {
              reached.add(next)
              queue.push(next)
            }
          }
        }
      }
    }
    return [...new Set([...cubes.keys()].filter((cube) => !reached.has(cube)).map((cube) => cubes.get(cube)))]
  }

  // every kind as it is, and the ones with thin parts in all their options.
  // The pipe of the shower is left out: it is held by the wall.
  const thin = ['chair', 'lounge', 'rocking', 'stool', 'office', 'side', 'coffee', 'desk', 'floorlamp', 'tablelamp', 'pendant', 'ceilinglight', 'tubelight', 'walllight', 'switchboard']
  for (const type of Object.keys(types).filter((name) => name !== 'shower')) {
    const { options, sizes = {} } = types[type]
    const all = [{}, ...(thin.includes(type) ? Object.entries(options).flatMap(([name, values]) => Object.keys(values).map((value) => ({ [name]: value }))) : [])]
    if (type === 'desk') all.push({ corner: 'yes', monitor: 'yes' })
    if (type === 'coffee') for (const shape of ['round', 'oval']) for (const base of ['legs', 'frame', 'cross', 'trestle']) all.push({ shape, base, shelf: 'yes' })
    for (const chosen of all) {
      const size = Object.assign({}, ...Object.entries(chosen).map(([name, value]) => sizes[`${name}=${value}`]))
      const piece = build(type, chosen, size)
      assert.deepEqual(loose(Object.assign(piece, { type })), [], `${type} ${JSON.stringify(chosen)} has loose parts`)
    }
  }
  console.log('pieces: ok')
} finally {
  await server.close()
}
