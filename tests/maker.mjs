// The furniture maker: does it understand words, can it build every kind of
// furniture, and is everything it suggests something it can also do?
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' })
const load = async (path) => (await server.ssrLoadModule(path)).default
try {
  const THREE = await server.ssrLoadModule('three')
  const readWords = await load('/src/maker/readWords.jsx')
  const makePiece = await load('/src/maker/makePiece.jsx')
  const describe = await load('/src/maker/describe.jsx')
  const toItem = await load('/src/maker/toItem.jsx')
  const changeByWords = await load('/src/maker/change.jsx')
  const ideasFor = await load('/src/maker/ideas.jsx')
  const types = await load('/src/maker/types.jsx')
  const { rebuilt } = await server.ssrLoadModule('/src/maker/change.jsx')
  const { completeRecipe } = await server.ssrLoadModule('/src/maker/recipe.jsx')
  const feet = (value) => Math.round((value / 0.3048) * 10) / 10

  // ---------- reading ----------
  const made = (text, before) => {
    const { recipe, size, unknown } = readWords(text, before)
    return { ...completeRecipe(recipe), size, unknown, name: describe(recipe) }
  }
  const sofa = made('Blue velvet sofa, 7 feet, golden legs')
  assert.equal(sofa.type, 'sofa')
  assert.equal(sofa.parts.body.material, 'velvet')
  assert.equal(sofa.parts.legs.material, 'metal')
  assert.equal(feet(sofa.size.width), 7)
  assert.deepEqual(sofa.unknown, [])
  assert.equal(sofa.name, 'Blue velvet sofa')

  const almari = made('Safed almari with 4 doors and mirror')
  assert.equal(almari.type, 'wardrobe')
  assert.equal(almari.options.doors, 4)
  assert.equal(almari.options.mirror, 'yes')

  const round = made('Round marble dining table for 6 people')
  assert.deepEqual([round.type, round.options.shape, round.parts.top.material], ['table', 'round', 'marble'])
  assert.equal(round.size.width, round.size.depth)

  // materials that are part of a name are not lost
  assert.deepEqual([made('cane chair').options.seat, made('cane chair').options.back, made('cane chair').name], ['cane', 'cane', 'Cane chair'])
  const veranda = made('Cane armchair with green seat')
  assert.deepEqual([veranda.type, veranda.options.back, veranda.options.seat], ['lounge', 'cane', 'padded'])
  assert.equal(made('wooden chair').options.seat, 'wood')
  assert.equal(made('dressing table without mirror').options.shape === undefined || made('dressing table without mirror').options.mirror !== 'yes', true)

  assert.ok(made('bookcase with doors').options.doors > 0)
  const chesterfield = made('emerald velvet chesterfield')
  assert.deepEqual([chesterfield.options.back, chesterfield.options.arms], ['tufted', 'rolled'])
  // a second piece is not built, but it is not forgotten either
  assert.deepEqual(readWords('rust linen armchair with a footstool').others, ['footstool'])
  assert.deepEqual(readWords('dressing table with mirror and stool').others, [])
  assert.deepEqual(readWords('light blue sofa with wooden legs').others, [])
  assert.equal(made('wardrobe with 3 drawers').options.drawers, 3)
  assert.equal(readWords('a spaceship').recipe, null)
  // lights and switchboards
  for (const [text, type, choice] of [
    ['black square ceiling light', 'ceilinglight', 'square'], ['4 feet tube light', 'tubelight', 'batten'], ['bulb holder', 'walllight', 'bulb'], ['wall light', 'walllight', 'updown'],
    ['bijli ka board', 'switchboard', 'wide'], ['small switchboard with usb', 'switchboard', 'small'], ['power socket', 'switchboard', 'power'], ['breaker box', 'switchboard', 'breakers'],
    ['hanging light', 'pendant', 'dome'], ['side board', 'cabinet', undefined], ['led tv', 'tv', undefined],
  ]) {
    const { recipe } = readWords(text)
    assert.deepEqual([recipe.type, recipe.options.style ?? (type === 'switchboard' ? recipe.options.layout : undefined)], [type, choice], text)
  }

  // colours and materials people use for furniture: none may end up as the
  // grey a piece has when nothing was said about it
  for (const words of ['cognac leather sofa', 'taupe sofa', 'champagne velvet armchair', 'leather armchair', 'wicker armchair', 'bamboo chair', 'whisky leather stool']) {
    const { unknown, name } = made(words)
    assert.deepEqual(unknown, [], words)
    assert.ok(!/grey/i.test(name), `${words} became ${name}`)
  }
  // the whole table is oak, unless only its top was meant or its legs are not
  const wooden = (text) => ['top', 'base'].map((name) => made(text).parts[name].color)
  assert.equal(new Set(wooden('oak table')).size, 1)
  assert.equal(new Set(wooden('table with oak top')).size, 2)
  assert.equal(new Set(wooden('oak table with black legs')).size, 2)
  assert.equal(made('marble table').parts.base.material, 'wood')

  // ---------- changing ----------
  const piece = toItem(readWords('blue velvet sofa').recipe)
  const longer = changeByWords(piece, '2 feet longer, no pillows')
  assert.equal(feet(longer.changes.width), feet(piece.width) + 2)
  assert.equal(longer.changes.recipe.options.pillows, 0)
  // steps in other words: [what is said, side, feet more or less]
  const table = toItem(readWords('dining table').recipe)
  const steps = [['1 foot wider', 'width', 1], ['longer by 2 feet', 'width', 2], ['add a foot to the width', 'width', 1], ['increase the depth by 6 inches', 'depth', 0.5], ['half a foot narrower', 'width', -0.5], ['2 foot aur lamba', 'width', 2], ['1 foot kam karo', 'width', -1]]
  for (const [words, side, more] of steps) assert.equal(feet(changeByWords(table, words).changes[side] - table[side]), more, words)
  assert.equal(feet(made('bed 7 feet long and 6 feet wide').size.depth), 7)
  assert.equal(feet(made('sofa 7 feet long, 3 feet deep').size.width), 7)
  assert.equal(changeByWords(piece, 'round marble table').other, true)
  assert.ok(changeByWords(piece, 'hello').problem)
  // the name follows the look, but a name somebody gave stays
  assert.equal(changeByWords(piece, 'emerald').changes.name, 'Emerald velvet sofa')
  assert.equal(changeByWords({ ...piece, name: 'Ammi ka sofa' }, 'emerald').changes.name, undefined)
  // a model file only gets another size and colour
  const file = { name: 'Sofa', model: 'sofa-03', width: 2.3, depth: 0.8, height: 0.9 }
  assert.deepEqual(Object.keys(changeByWords(file, 'dark green', 'Cloth').changes.colors), ['Cloth'])
  assert.equal(feet(changeByWords(file, '1 foot longer', 'Cloth').changes.width - file.width), 1)
  assert.ok(changeByWords(file, 'round arms', 'Cloth').problem)

  // ---------- building ----------
  // Every kind with each of its choices, checked for holes in the numbers and
  // for a size close to the one asked for
  const box = new THREE.Box3()
  let built = 0
  for (const [type, { options, limits, size }] of Object.entries(types)) {
    const choices = [{}, ...Object.entries(options).flatMap(([option, values]) => Object.keys(values).map((value) => ({ [option]: value })))]
    for (const choice of choices) {
      const model = makePiece({ type, options: choice })
      box.setFromObject(model)
      const real = box.getSize(new THREE.Vector3())
      const label = `${type} ${JSON.stringify(choice)}`
      assert.ok([...real.toArray(), ...box.min.toArray()].every(Number.isFinite), `${label} has broken points`)
      assert.ok(real.x < size[0] * 2.4 + 0.3 && real.z < size[1] * 2.4 + 0.5 && real.y < size[2] * 1.7 + 0.4, `${label} is far larger than asked: ${real.toArray()}`)
      built++
    }
    // the smallest and the largest one
    for (const [width, depth, height] of limits) assert.ok(makePiece({ type }, { width, depth, height }).children.length, type)
  }

  // ---------- ideas ----------
  let asked = 0
  for (const type of Object.keys(types)) {
    const item = toItem({ type })
    for (let n = 0; n < 24; n++) {
      const ideas = ideasFor(item, n)
      assert.ok(ideas.length >= 2, `${type} has only ${ideas.length} ideas`)
      for (const idea of ideas) {
        const { changes, problem, unknown } = changeByWords(item, idea)
        assert.ok(!problem && !unknown.length, `"${idea}" for a ${type}: ${problem || 'unknown ' + unknown}`)
        const { recipe, width, depth, height } = changes
        const same = JSON.stringify([recipe, width, depth, height]) === JSON.stringify([rebuilt(item, { recipe: completeRecipe(item.recipe), size: item }).recipe, item.width, item.depth, item.height])
        assert.ok(!same, `"${idea}" changes nothing on a ${type}`)
        asked++
      }
    }
  }
  console.log(`maker: ok (${built} models built, ${asked} ideas tried)`)
} finally {
  await server.close()
}
