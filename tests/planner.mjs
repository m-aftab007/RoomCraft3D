// The room designer: does it understand a request, and is every layout it
// makes free of overlaps, blocked doors and furniture outside the room?
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' })
const load = (path) => server.ssrLoadModule(path)
try {
  const { default: readRequest } = await load('/src/planner/readRequest.jsx')
  const { default: talk, newSession, toDesign, fromDesign, furnitureWith, rearrange, wordFor } = await load('/src/planner/talk.jsx')
  const { default: types } = await load('/src/maker/types.jsx')
  const { default: arrange } = await load('/src/planner/arrange.jsx')
  const { default: kindOf } = await load('/src/planner/kinds.jsx')
  const { drawRoom, isInside } = await load('/src/planner/room.jsx')
  const { small } = await load('/src/planner/explain.jsx')
  const { analyze } = await load('/src/canvas/review.jsx')
  const { pieceCorners } = await load('/src/canvas/clearance.jsx')
  const { feet } = await load('/src/lib/units.jsx')
  const { default: groups } = await load('/src/data/furniture.jsx')
  const catalogue = groups.flatMap((group) => group.items)
  const library = { catalogue }

  // ---------- reading ----------
  const read = (text) => readRequest(text, library)
  const inFeet = ({ size }) => size.map((side) => Math.round(side / 0.3048))
  const kinds = ({ pieces }) => pieces.filter((piece) => !piece.not).flatMap((piece) => Array(piece.amount ?? 1).fill(piece.type)).sort()

  const bedroom = read('My bedroom is 14 by 12 feet. A king size bed, a white wardrobe with 3 doors, two bedside tables and a desk near the window. No TV.')
  assert.equal(bedroom.kind, 'bedroom')
  assert.deepEqual(inFeet(bedroom), [14, 12])
  assert.deepEqual(kinds(bedroom), ['bed', 'bedside', 'bedside', 'desk', 'wardrobe'])
  assert.equal(bedroom.pieces.find((piece) => piece.type === 'wardrobe').said.options.doors, 3)
  assert.equal(bedroom.pieces.find((piece) => piece.type === 'desk').wish.where, 'window')
  assert.ok(bedroom.pieces.find((piece) => piece.type === 'tv').not)

  const urdu = read('mera kamra 12 by 14 feet ka hai, ek double bed, almari aur study table khirki ke paas chahiye')
  assert.deepEqual(inFeet(urdu), [12, 14])
  assert.deepEqual(kinds(urdu), ['bed', 'desk', 'wardrobe'])
  assert.equal(urdu.pieces.find((piece) => piece.type === 'desk').wish.where, 'window')

  assert.deepEqual(inFeet(read('lounge 15 feet long 12 feet wide')), [15, 12])
  assert.deepEqual(inFeet(read('a room 4.5m x 3.6m with a bed')), [15, 12])
  assert.equal(read('a 9x12 rug and a sofa').size, null) // the size of the rug, not of the room
  assert.deepEqual(kinds(read('7 seater sofa set and a center table')), ['armchair', 'armchair', 'coffee', 'sofa', 'sofa'])
  assert.deepEqual(kinds(read('dining table with 6 chairs')), ['chair', 'chair', 'chair', 'chair', 'chair', 'chair', 'table'])
  assert.deepEqual(kinds(read('soffa, tabel and wardrob')), ['sofa', 'table', 'wardrobe'])
  // the shelves of a bookcase are no pieces of their own
  assert.deepEqual(kinds(read('a bookshelf with 4 shelves and a desk')), ['desk', 'shelf'])
  const [almari, ...others] = read('wardrobe with 3 doors, 2 drawers and a mirror').pieces
  assert.deepEqual([others.length, almari.said.options.doors, almari.said.options.drawers, almari.said.options.mirror], [0, 3, 2, 'yes'])

  // ---------- which tool of the Studio a sentence is for ----------
  const { default: toolFor } = await load('/src/components/studio/toolFor.jsx')
  const goals = {
    models: ['blue velvet sofa', 'dining table 6 by 3 feet', 'carpet 10 by 8 feet', 'bathroom basin', 'living room sofa', 'safed almari with 4 darwaze', 'bookshelf with 5 shelves'],
    designer: ['bedroom', 'my room is 12 by 14 feet', 'room 10 by 12 with a bed near the window', 'bed, wardrobe and desk', 'table with 6 chairs', 'a blue sofa for my living room', 'suggest the best layout for my kitchen'],
    images: ['draw a cane chair', 'a picture of a red sofa', 'Draw me a cosy living room with plants'],
  }
  for (const [tool, sentences] of Object.entries(goals)) for (const text of sentences) assert.equal(toolFor(text).tool, tool, text)
  assert.deepEqual(goals.images.map((text) => toolFor(text).about), ['furniture', 'furniture', 'room'])
  const without = read('dressing table without stool, wardrobe without mirror').pieces
  assert.deepEqual(without.map(({ said }) => said.options.stool || said.options.mirror), ['no', 'no'])
  const [plain] = read('dressing table with no lights and no stool').pieces
  assert.deepEqual([plain.said.options.lights, plain.said.options.stool], ['no', 'no'])
  const lounge = read('TV lounge 16 by 20 feet with an L shaped sofa and a 65 inch TV') // the first TV is the name of the room
  assert.deepEqual([inFeet(lounge), kinds(lounge)], [[16, 20], ['sofa', 'tv']])
  assert.deepEqual(inFeet(read('a desk in my office 10 by 12')), [10, 12])
  // the words of the buttons in the Room Designer, for every kind of furniture
  for (const type of Object.keys(types)) {
    const word = wordFor({ type })
    for (const text of [`Make the ${word} bigger`, `Make the ${word} dark blue`, `Move the ${word} to another wall`, `Remove the ${word}`]) assert.deepEqual(read(text).pieces.map((piece) => piece.type), [type], text)
  }
  // no everyday word is taken for a typing mistake
  assert.deepEqual(kinds(read('please plan it closer to the certain country style, over there')), [])
  const doors = read('living room 18x15, door on the front wall and two windows on the left wall').openings
  assert.deepEqual(doors.map(({ type, wall, count }) => [type, wall, count]), [['door', 'front', 1], ['window', 'left', 2]])
  assert.equal(read('window opposite the door').openings[0].wall, 'back')
  assert.equal(read('white walls and a marble floor').floor.name, 'Marble')
  assert.deepEqual(read('tv on the wall opposite the sofa').pieces[0].wish, { beside: 'sofa', opposite: true })

  // ---------- every layout must be possible ----------
  const check = (plan, pieces, corners, where) => {
    const wrong = analyze({ ...plan, furniture: pieces }).issues.filter((issue) => /overlaps|crosses|outside|blocks/.test(issue.title))
    assert.deepEqual(wrong.map((issue) => issue.title), [], where)
    for (const piece of pieces) {
      assert.ok([piece.x, piece.y, piece.rotation, piece.width].every(Number.isFinite), where)
      if (!piece.lift) assert.ok(pieceCorners(piece).every((corner) => isInside(corner, corners, 0.02)), `${where}: ${piece.name} is outside`)
    }
  }

  let seed = 7
  const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
  const pick = (list) => list[Math.floor(random() * list.length)]
  const [walls, ends] = [['back', 'front', 'left', 'right'], ['left', 'middle', 'right', 'back', 'front']]
  for (let i = 0; i < 24; i++) {
    const plan = drawRoom({
      width: feet(8 + Math.floor(random() * 13)), depth: feet(8 + Math.floor(random() * 11)),
      openings: [{ type: 'door', wall: pick(walls), at: pick(ends) }, { type: 'window', wall: pick(walls), at: pick(ends) }],
    })
    const items = Array.from({ length: 3 + Math.floor(random() * 8) }, (_, k) => {
      const item = pick(catalogue)
      return { ...item, itemId: item.id, key: 'k' + k, type: kindOf(item), lift: item.lift || 0, flexible: random() < 0.3 }
    })
    const layouts = await arrange(plan, items)
    assert.ok(layouts.length, `room ${i} has a layout`)
    for (const layout of layouts) {
      check(plan, layout.pieces, layout.room.corners, `room ${i}`)
      assert.equal(layout.pieces.length + layout.without.length, items.length, `room ${i}: nothing gets lost`)
    }
  }

  // ---------- a conversation ----------
  let session = newSession()
  const say = async (text) => {
    const result = await talk(session, text, library)
    if (result.session) session = result.session
    if (session.options.length) {
      const layout = session.options[session.picked]
      check(session.plan, layout.pieces, layout.room.corners, text)
    }
    return result
  }
  const placed = (type) => session.options[session.picked].pieces.filter((piece) => piece.type === type)

  await say('bedroom 14 by 12 feet with a king size bed, two bedside tables, a wardrobe and a desk near the window')
  assert.equal(placed('bed').length, 1)
  assert.equal(placed('office').length, 1) // the desk gets a chair
  const [before] = placed('bed')
  const { reply } = await say('make the bed green')
  assert.match(reply.title, /green bed/i)
  assert.deepEqual([placed('bed')[0].x, placed('bed')[0].y], [before.x, before.y]) // a new colour moves nothing
  await say('move the bed to the right wall')
  assert.equal(placed('bed')[0].rotation, 90) // its back is at the right wall
  await say('remove the desk')
  assert.equal(placed('desk').length + placed('office').length, 0)
  await say('add a plant in the corner')
  assert.equal(placed('plant').length, 1)
  await say('the room is 16 by 14 feet')
  assert.deepEqual(session.size.map((side) => Math.round(side / 0.3048)), [16, 14])
  assert.ok((await talk(session, 'what colour goes with green?', library)).question)
  assert.ok((await talk(session, 'open it in the editor', library)).open)

  // to the editor and back again
  const design = toDesign(session)
  assert.ok(design.furniture.every((piece) => piece.id && piece.itemId && piece.name))
  const again = fromDesign(design)
  assert.equal(again.items.length, design.furniture.length)

  // ---------- a room that was drawn in the editor ----------
  // two rooms side by side; everything of the left one stands on a heap
  const other = design.furniture.map((piece) => ({ ...piece, id: 'other-' + piece.id, x: piece.x + 20 }))
  const shift = ({ x, y }) => ({ x: x + 20, y })
  const house = {
    ...design,
    walls: [...design.walls, ...design.walls.map((wall) => ({ id: 'other-' + wall.id, start: shift(wall.start), end: shift(wall.end) }))],
    openings: [...design.openings, ...design.openings.map((opening) => ({ ...opening, id: 'other-' + opening.id, wallId: 'other-' + opening.wallId }))],
    furniture: [...design.furniture.map((piece) => ({ ...piece, x: 2, y: 2 })), ...other],
  }
  const drawn = fromDesign(house, house.furniture[0].id)
  assert.deepEqual([drawn.items.length, drawn.rest.length, drawn.plan.walls.length], [design.furniture.length, other.length, design.walls.length])
  assert.equal(fromDesign(house, other[0].id).rest[0].id, house.furniture[0].id) // the room of the chosen piece
  assert.equal(fromDesign({ ...design, walls: design.walls.slice(1) }), null) // not closed

  const tidied = await rearrange(drawn)
  assert.ok(tidied.session.options[0].score > 60 && tidied.reply.points.length, tidied.reply.title)
  const everything = furnitureWith(tidied.session)
  assert.deepEqual(everything.map((piece) => piece.id).sort(), house.furniture.map((piece) => piece.id).sort()) // nothing is lost
  assert.ok(other.every((piece) => everything.includes(piece))) // the other room is not touched
  assert.ok(!analyze({ ...tidied.session.plan, furniture: everything.filter((piece) => !other.includes(piece)) }).issues.some(({ penalty }) => penalty >= 25))

  // words change the furniture, but never the walls the user drew
  const more = await talk(tidied.session, 'add a plant. The room is 30 by 30 feet', library)
  assert.equal(more.session.plan, drawn.plan)
  assert.match(more.reply.notes.join(' '), /walls, doors and windows stay/)
  assert.equal(furnitureWith(more.session).length, house.furniture.length + 1)
  const cleared = await talk(tidied.session, 'clear the room', library)
  assert.deepEqual(furnitureWith(cleared.session), other)
  const furnished = await talk({ ...cleared.session, kind: 'bedroom' }, 'Furnish it for me', library)
  assert.ok(furnitureWith(furnished.session).length > other.length + 3)

  // a dressing table has its mirror and its stool with it
  session = newSession()
  await say('bedroom 12 by 14 with a king bed, a wardrobe and a dressing table with round mirror and stool')
  assert.equal(placed('dressing').length, 1)
  assert.equal(placed('mirror').length + placed('stool').length + placed('drawers').length, 0)
  assert.equal(placed('dressing')[0].recipe.options.shape, 'round')
  assert.equal(session.options.length, 3) // one wall with many good places does not push out the others

  session = newSession()
  await say('dining room for 8 people 16x13')
  assert.equal(placed('chair').length, 8)

  // My Models are known by their names, and a furnished room is built around them
  const own = [{ id: 'mine-1', kind: 'photo-chair', name: 'Cream chair', model: 'local-1', width: 0.56, depth: 0.6, height: 0.9 }]
  const { session: around } = await talk(newSession(), 'Furnished dining room, 14 by 12 feet, with 4 Cream chairs', { ...library, own })
  const inIt = around.options[0].pieces.map(kindOf)
  assert.equal(around.options[0].pieces.filter(({ name }) => name === 'Cream chair').length, 4)
  assert.deepEqual([inIt.includes('table'), inIt.includes('rug'), inIt.filter((kind) => kind === 'chair').length], [true, true, 4])
  // but "furnish it with a bed and a wardrobe" asks for no more than these
  assert.equal((await talk(newSession(), 'furnish my bedroom with a bed and a wardrobe', library)).session.items.length, 2)

  // catalogue names inside a sentence
  const { reply: shelved } = await talk(newSession(), 'living room 16 by 14 feet with a sofa, a coffee table and display shelves', library)
  assert.ok(shelved.points.some(({ text }) => text.startsWith('The display shelves are at the ')), JSON.stringify(shelved.points))
  assert.deepEqual(['TV Unit', 'L Shaped Sofa', 'Chest of Drawers', 'IKEA Shelf'].map(small), ['TV unit', 'L shaped sofa', 'chest of drawers', 'IKEA shelf'])

  // four ceiling lights share the ceiling, around the fan, and the
  // switchboard is on the wall of the door, close to it
  const { session: lit } = await talk(newSession(), 'bedroom 14 by 12 feet with a bed, a ceiling fan, 4 ceiling lights, a tube light and a switchboard', library)
  const { pieces: electric, room: litRoom } = lit.options[0]
  const of = (type) => electric.filter((piece) => kindOf(piece) === type)
  assert.deepEqual(['ceilinglight', 'fan', 'tubelight', 'switchboard'].map((type) => of(type).length), [4, 1, 1, 1])
  const [lights, [board]] = [of('ceilinglight'), of('switchboard')]
  assert.equal(new Set(lights.map(({ x }) => x.toFixed(2))).size, 2)
  assert.equal(new Set(lights.map(({ y }) => y.toFixed(2))).size, 2)
  assert.ok(lights.every(({ lift, height }) => Math.abs(lift + height - feet(10)) < 0.001))
  assert.ok(litRoom.doors.some(({ centre, width }) => Math.hypot(centre.x - board.x, centre.y - board.y) < width / 2 + 0.5))
  console.log('planner: ok')
} finally {
  await server.close()
}
