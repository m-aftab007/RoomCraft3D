// The conversation about a room. Every message changes the session: the
// room, the list of furniture and the wishes. Then the layout is made anew
// (arrange.jsx) and the answer says what was done and why (explain.jsx).
//
// The understanding and the arranging happen in the browser. Only open
// questions ("what goes well with brown?") are for the online AI; for these
// talk() returns { question } and the page asks it.

import { analyze } from '../canvas/review.jsx'
import standardRecipes from '../data/standardRecipes.jsx'
import { feet, formatLength } from '../lib/units.jsx'
import readWords, { tidy } from '../maker/readWords.jsx'
import describe from '../maker/describe.jsx'
import toItem from '../maker/toItem.jsx'
import types from '../maker/types.jsx'
import { completeRecipe, liftOf, optionSize, shortRecipe } from '../maker/recipe.jsx'
import arrange from './arrange.jsx'
import explain, { list, plural, small } from './explain.jsx'
import kindOf, { seats } from './kinds.jsx'
import readRequest from './readRequest.jsx'
import { readKind } from './readRoom.jsx'
import toRoom, { drawRoom, isInside, roomsIn } from './room.jsx'
import { opposite, roomName } from './roomWords.jsx'
import typicalSet, { kindFrom, normalSize, sizeFor } from './sets.jsx'
import dress from './dress.jsx'
import styles, { styleFloor } from './styles.jsx'
import tipFor from './tips.jsx'

export const newSession = () => ({ kind: null, style: 'warm', size: null, guessed: null, openings: [], none: [], plan: null, fixed: false, wallColor: null, floor: null, items: [], wishes: [], options: [], picked: 0, last: null })

// ---------- the room ----------

const placesOnWall = { 1: ['middle'], 2: [0.27, 0.73], 3: [0.2, 0.5, 0.8] }

// The walls, doors and windows of the session as the editor stores them.
// What was not said gets the most usual answer: a door at the front, one
// window opposite.
const planOf = ({ size: [width, depth], openings, none, kind }) => {
  const bath = kind === 'bathroom'
  const doors = openings.filter((o) => o.type === 'door')
  if (!doors.length) doors.push({ type: 'door' })
  const out = doors.map((door, i) => {
    const wall = door.wall || ['front', 'left', 'right'][i]
    const end = ['back', 'front'].includes(wall) ? (i ? 'left' : 'right') : 'front'
    return { type: 'door', wall, at: !door.at || door.at === 'corner' ? end : door.at, width: door.width || feet(bath ? 2.5 : door.big ? 5 : 3) }
  })
  const windows = openings.filter((o) => o.type === 'window')
  if (!windows.length && !none.includes('window')) windows.push({ type: 'window' })
  const free = [opposite[out[0].wall], 'back', 'left', 'right', 'front'].filter((wall, i, all) => all.indexOf(wall) === i && !out.some((o) => o.wall === wall))
  for (const window of windows) {
    const wall = window.wall || free.find((name) => !out.some((o) => o.type === 'window' && o.wall === name)) || free[0]
    const wallLength = ['back', 'front'].includes(wall) ? width : depth
    const real = window.width || (bath ? feet(2) : window.big ? Math.min(feet(8), wallLength * 0.6) : window.small ? feet(2.5) : undefined)
    const at = window.at === 'corner' ? (['back', 'front'].includes(wall) ? 'left' : 'back') : window.at || 'middle'
    const crowd = windows.filter((other) => (other.wall || wall) === wall).length > 1
    out.push({ type: 'window', wall, at, width: real || (crowd ? Math.min(feet(4.5), wallLength * 0.3) : undefined) })
  }
  return drawRoom({ width, depth, openings: out })
}

const addOpenings = (session, said, first) => {
  const parts = said.openings.flatMap((o) => {
    if (o.count === 1) return [o]
    // two windows: side by side on the wall that was said, or on two walls
    return Array.from({ length: o.count }, (_, i) => ({ ...o, at: o.wall ? placesOnWall[o.count][i] : null, count: 1 }))
  })
  let openings = first ? [] : session.openings
  for (const type of ['door', 'window']) {
    const now = parts.filter((o) => o.type === type)
    if (!now.length) continue
    openings = said.adding ? [...openings, ...now] : [...openings.filter((o) => o.type !== type), ...now]
  }
  return openings
}

const roomOf = (session) => {
  if (session.fixed) {
    const room = toRoom(session.plan)
    const [xs, ys] = [room.corners.map((c) => c.x), room.corners.map((c) => c.y)]
    return { width: Math.max(...xs) - Math.min(...xs), depth: Math.max(...ys) - Math.min(...ys), area: room.area, windows: room.windows.length }
  }
  const [width, depth] = session.size
  const windows = session.plan ? session.plan.openings.filter((o) => o.type === 'window').length : 1
  return { width, depth, area: width * depth, windows }
}

// ---------- furniture ----------

const seatsAt = { 2: [0.8, 0.8], 4: [1.2, 0.8], 5: [1.4, 0.85], 6: [1.6, 0.9], 7: [1.9, 0.95], 8: [2.05, 1], 10: [2.6, 1.05], 12: [3.1, 1.1] }
const nearestSeats = (n) => seatsAt[Object.keys(seatsAt).map(Number).reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a))]

const makeItem = (type, session, { said, size, item, text = '', people } = {}) => {
  const key = crypto.randomUUID()
  if (item) return { ...item, key, type: kindOf(item), lift: item.lift || 0, flexible: false }
  const real = type === 'sink' ? 'counter' : type
  const look = dress(real, session.style, said)
  if (type === 'sink') look.options.sink = 'yes'
  if (real === 'mirror' && !/standing|leaning|full|floor|tall/.test(text)) Object.assign(look.options, { standing: 'no', shape: session.kind === 'bathroom' && !look.options.shape ? 'round' : look.options.shape || 'arch' })
  if (real === 'counter' && type !== 'sink' && look.options.drawers === undefined) look.options.drawers = 2

  const recipe = completeRecipe(look)
  let dims = size
  if (!dims) {
    const [width, depth, height] = sizeFor(type, roomOf(session), session.kind)
    dims = { ...optionSize(real, recipe.options), ...(width && { width }), ...(depth && { depth }), ...(height && { height }) }
    if (real === 'table' && people) [dims.width, dims.depth] = nearestSeats(people)
    if (recipe.options.shape === 'round' && ['table', 'coffee'].includes(real)) dims.width = dims.depth = real === 'coffee' ? 0.85 : Math.max(0.75, Math.min(1.55, (dims.width + dims.depth) / 2 + 0.1))
    if (real === 'mirror' && recipe.options.standing === 'no') Object.assign(dims, recipe.options.shape === 'round' ? { width: 0.65, height: 0.65, depth: 0.05 } : { width: 0.7, height: 0.95, depth: 0.05 })
  }
  return { ...toItem(recipe, dims), key, type: real, flexible: !size, sink: type === 'sink' }
}

// A new look for a piece that is already there: "make it blue", "longer"
const changeItem = (item, text, session) => {
  if (!item.recipe) {
    // the artists' models cannot be changed by words here, but one can be made
    const { recipe } = readWords(`${types[item.type]?.label || ''} ${text}`)
    return recipe ? { ...makeItem(item.type, session, { said: recipe, size: { width: item.width, depth: item.depth, height: item.height } }), key: item.key } : item
  }
  const { recipe, size } = readWords(text, { recipe: item.recipe, size: { width: item.width, depth: item.depth, height: item.height } })
  if (!recipe || recipe.type !== item.recipe.type) return item
  const resized = ['width', 'depth', 'height'].some((side) => Math.abs(size[side] - item[side]) > 0.01)
  return { ...item, name: describe(recipe), ...size, lift: item.lift ? liftOf(recipe, size) : 0, recipe: shortRecipe(recipe), flexible: item.flexible && !resized }
}

// Pieces that need something else: a table chairs, a TV unit a TV, and a
// sofa set a table in the middle
const companions = (items, session, refused, set) => {
  const has = (...names) => items.some((item) => names.includes(item.type))
  const out = []
  const notes = []
  const add = (type, n, note, more) => {
    if (refused.has(type)) return
    out.push(...Array.from({ length: n }, () => makeItem(type, session, more)))
    notes.push(note)
  }
  const table = items.find((item) => item.type === 'table')
  if (table && !has('chair', 'stool', 'bench')) {
    const n = table.width > 1.9 ? 8 : table.width > 1.45 ? 6 : table.width > 0.95 ? 4 : 2
    add('chair', n, `${plural(n, 'chair')} for the table`)
  }
  if (has('desk') && !has('office') && !items.some((item) => ['chair', 'stool'].includes(item.type) && !table)) add('office', items.filter((item) => item.type === 'desk').length, 'a chair for the desk')
  if (has('tvunit') && !has('tv')) add('tv', 1, 'a TV on the TV unit')
  if (set && !has('coffee')) add('coffee', 1, 'a coffee table for the sofas')
  return { out, notes }
}

// What is only there because of something else, and goes with it
const belongings = { desk: ['office'], table: ['chair'], bed: ['bedside'], sofa: ['coffee', 'side'] }

const refit = (session) => {
  // a TV hangs on the wall when there is nothing to stand on
  const unit = session.items.some((item) => item.type === 'tvunit')
  return session.items.map((item) => {
    if (item.type !== 'tv' || !item.recipe || /\b(standing)\b/.test(item.text || '') || session.drawn?.has(item.key)) return item
    const recipe = completeRecipe({ ...item.recipe, options: { ...item.recipe.options, standing: unit ? 'yes' : 'no' } })
    const depth = unit ? 0.24 : 0.06
    return { ...item, recipe: shortRecipe(recipe), depth, lift: liftOf(recipe, { height: item.height }) }
  })
}

// ---------- wishes ----------

const wallOf = (where, session, who) => {
  const { width, depth } = roomOf(session)
  const door = toRoom(session.plan)?.doors[0]?.side.name || 'front'
  if (where === 'opposite door') return opposite[door]
  if (where === 'long') return width >= depth ? 'back' : 'left'
  if (where === 'short') return width >= depth ? 'left' : 'back'
  if (where !== 'other') return where
  // "on another wall": the one opposite where it is now
  const layout = session.options[session.picked]
  const spot = layout?.spots.find(({ pieces }) => pieces.some((piece) => piece.type === who))
  const piece = spot?.pieces.find((one) => one.type === who)
  const now = piece && layout.room.sides.reduce((best, side) => (Math.cos(((piece.rotation - side.rotation) * Math.PI) / 180) > Math.cos(((piece.rotation - best.rotation) * Math.PI) / 180) ? side : best))
  return now ? opposite[now.name] : 'left'
}

const placeWords = { window: 'by the window', door: 'by the door', corner: 'in a corner', middle: 'in the middle', away: 'away from the door', 'opposite door': 'opposite the door', left: 'at the left wall', right: 'at the right wall', back: 'at the back wall', front: 'at the front wall', long: 'at the long wall', short: 'at the short wall', other: 'at another wall' }

// Was the wish fulfilled? Checked in the finished layout, so the answer
// never claims something the plan does not show.
const isGranted = (wish, layout) => {
  const { pieces, room } = layout
  const piece = pieces.find((one) => one.type === wish.who || one.key === wish.who)
  if (!piece) return true
  const reach = Math.max(piece.width, piece.depth) / 2
  const near = (points, more) => points.some((p) => Math.hypot(p.x - piece.x, p.y - piece.y) < reach + more)
  if (wish.where === 'window') return near(room.windows.map((w) => w.centre), 0.9)
  if (wish.where === 'door') return near(room.doors.map((d) => d.centre), 1.7)
  if (wish.where === 'corner') return near(room.corners, 0.8)
  if (['left', 'right', 'back', 'front'].includes(wish.where)) return room.sides.some((side) => side.name === wish.where && Math.abs((piece.x - side.origin.x) * side.n.x + (piece.y - side.origin.y) * side.n.y) < Math.max(piece.width, piece.depth) / 2 + 0.5)
  if (wish.beside) {
    const other = pieces.find((one) => one.type === wish.beside && one !== piece)
    return !other || Math.hypot(other.x - piece.x, other.y - piece.y) < reach + Math.max(other.width, other.depth) / 2 + (wish.opposite ? 4 : 1.1)
  }
  return true
}

// ---------- the answer ----------

// What the page shows: a title, the reasons (points), what else is good to
// know (notes), what did not work out (problems) and what to say next (chips)
const say = (title, more) => ({ title, points: [], notes: [], problems: [], chips: [], ...more })

const NEXT = /\b(another|other|different|next|new|dusra|doosra|more)\s+(option|options|layout|layouts|arrangement|idea|ideas|version|way|plan)\b|^(next|another one|show (me )?another|try again|something else|dusra dikhao|aur dikhao)\b/
const PICK = /\b(?:option|layout|number|plan)\s*(\d)\b|\b(first|second|third)\s+(?:one|option|layout)\b/
const WHY = /^(why|how come|kyun|kyu|kiyun)\b|\bexplain\b|\breasons?\b/
const RESET = /\b(start (again|over|new|fresh)|new room|another room|reset|clear (all|everything|the room)|shuru se|naya kamra)\b/
const OPEN = /\b(open|edit|use|take|load|send|save)\b.*\b(editor|2d|3d|project)\b/
const POLITE = /^(can|could|would|will) you\b|^(how|what) about\b|^i\b/
const QUESTION = /\?|^(what|which|where|how|is|are|does|do i|should|can i|when|who|kya|kaise|kitna|kitni|kahan|konsa|konsi)\b/

const finishing = { bedroom: ['curtain', 'picture', 'tablelamp', 'plant', 'fan', 'rug'], default: ['curtain', 'picture', 'plant', 'rug', 'fan'] }

const chipsFor = (session, layout) => {
  const has = (type) => session.items.some((item) => item.type === type)
  const chips = []
  if ((finishing[session.kind] || finishing.default).filter((type) => !has(type)).length > 2 && !['bathroom', 'kitchen'].includes(session.kind)) chips.push('Add finishing touches')
  if (session.options.length > 1) chips.push('Another option')
  const main = ['bed', 'sofa', 'table', 'desk'].find(has)
  const wall = layout && main && layout.spots.find((spot) => spot.group.main.type === main)?.side?.name
  if (wall && main !== 'sofa') chips.push(`Move the ${main} to the ${opposite[wall]} wall`)
  chips.push(session.style === 'luxury' ? 'Make it Scandinavian' : 'Make it luxury')
  if (session.guessed) chips.unshift('The room is 14 by 12 feet')
  if (!has('desk') && ['bedroom', 'kids'].includes(session.kind)) chips.push('Add a desk near the window')
  if (!has('plant') && !chips.includes('Add finishing touches')) chips.push('Add a plant in the corner')
  chips.push('Why this layout?')
  return chips.slice(0, 5)
}

// "The bed is at the right wall now."
const movedTitle = (session) => {
  const done = session.wishes.filter((wish) => wish.now && isGranted(wish, session.options[session.picked]))
  if (!done.length) return 'I tried another arrangement.'
  const place = (wish) => `the ${small(types[wish.who]?.label || wish.who)} is ${wish.beside ? `${wish.opposite ? 'opposite' : 'beside'} the ${small(types[wish.beside]?.label || wish.beside)}` : placeWords[wish.said || wish.where]}`
  const text = list(done.map(place))
  return `${text[0].toUpperCase()}${text.slice(1)} now.`
}

const styleName = (style) => (style === 'scandi' ? 'Scandinavian' : styles[style].name.toLowerCase())
// what a new look changes about a piece that keeps its place
const pick = (item) => (item ? { name: item.name, recipe: item.recipe, colors: item.colors, model: item.model } : {})

const sizeText = ({ width, depth }) => `${formatLength(width).replace(' 0"', '')} × ${formatLength(depth).replace(' 0"', '')}`

// A piece that stands where it stood and is as large as before is no news
const isNews = (key, layout, before) => {
  const [now, then] = [layout, before].map(({ pieces }) => pieces.find((piece) => piece.key === key))
  return now && (!then || Math.hypot(now.x - then.x, now.y - then.y) > 0.25 || Math.abs(now.rotation - then.rotation) > 5 || Math.abs(now.width - then.width) > 0.08)
}

// before is the layout the user saw until now; what was said about it is not
// said again.
const answer = (session, { title, notes = [], before = null }) => {
  const layout = session.options[session.picked]
  const all = explain(layout, session.items)
  const points = before ? all.points.filter((point) => point.key && isNews(point.key, layout, before)) : all.points
  // what I added on my own and did not fit is nobody's loss
  const left = all.left.filter((item) => !item.auto)
  const missed = session.wishes.filter((wish) => (wish.where || wish.beside) && !isGranted(wish, layout))
  const without = [...new Set(left.map((item) => item.type))].map((type) => {
    const name = small(types[type]?.label || type)
    const [n, all] = [left.filter((item) => item.type === type).length, session.items.filter((item) => item.type === type).length]
    return n < all ? `${plural(n, name)} of ${all}` : n > 1 ? plural(n, name) : `the ${name}`
  })
  const problems = []
  if (missed.length) problems.push(`I could not put ${list(missed.map((wish) => `the ${small(types[wish.who]?.label || wish.who)} ${wish.beside ? `beside the ${small(types[wish.beside]?.label || wish.beside)}` : placeWords[wish.said || wish.where]}`))}: something else would be in the way there.`)
  if (without.length) problems.push(`There is no good place left for ${list(without)}. ${session.fixed ? (left.every((item) => session.drawn.has(item.key)) ? 'I left it where it was.' : 'Take something out first.') : 'Take something out, or tell me the room is larger.'}`)
  const told = session.told || []
  session.told = problems
  return say(title, { points, notes, problems: problems.filter((problem) => !told.includes(problem)), chips: chipsFor(session, layout), score: layout.score })
}

// ---------- one message ----------

// Kinds that take each other's place: who has a bunk bed needs no other bed
const beds = ['bed', 'bunk', 'charpai']
const together = (type) => [seats, beds, ['chair', 'stool']].find((list) => list.includes(type)) || (type === 'sink' ? ['counter'] : [type])

// library: { own, catalogue }, see readRequest.jsx. Returns
//   { session, reply }          something changed
//   { reply }                   only an answer
//   { question, reply | null }  for the online AI; reply is the local answer
//   { open: true }              the design should be opened in the editor
const talk = async (old, text, library = {}) => {
  const clean = tidy(text).trim()
  const first = !old.plan
  let session = { ...old }

  if (RESET.test(clean) && clean.split(/\s+/).length < 7) {
    if (old.fixed) return { session: { ...old, items: [], wishes: [], options: [], picked: 0 }, reply: say('The room is empty now. What should be in it?', { chips: ['Furnish it for me'] }) }
    return { session: newSession(), reply: say('A new room. How large is it, and what should be in it?') }
  }
  if (!first) {
    if (OPEN.test(clean) && !session.fixed) return { open: true }
    const pick = clean.match(PICK)
    const n = pick ? (pick[1] ? +pick[1] : ['first', 'second', 'third'].indexOf(pick[2]) + 1) - 1 : NEXT.test(clean) ? (session.picked + 1) % session.options.length : -1
    if (n >= 0) {
      if (session.options.length < 2 || !session.options[n]) return { reply: say(session.options.length < 2 ? 'This is the only good layout I found for these pieces. Ask for another place for something, and I will build it around that.' : `There are only ${session.options.length} options.`, { chips: chipsFor(session, session.options[session.picked]) }) }
      session.picked = n
      return { session, reply: answer(session, { title: `Option ${n + 1} of ${session.options.length}` }) }
    }
    if (WHY.test(clean)) {
      const layout = session.options[session.picked]
      const said = readRequest(clean, library).pieces[0]?.type
      const { points } = explain(layout, session.items)
      const about = said && points.filter((point) => point.about === said || layout.spots.some((spot) => spot.group.main.key === point.key && spot.pieces.some((piece) => piece.type === said)))
      return { reply: say(about?.length ? 'Because of this:' : 'These are the reasons for this layout.', { points: about?.length ? about : points, notes: ['I tried every wall for each piece, dropped all layouts with a blocked door or an overlap, and kept the ones with the best walkways, light and views.'], chips: chipsFor(session, layout) }) }
    }
  }
  if (QUESTION.test(clean) && !POLITE.test(clean)) {
    const tip = tipFor(clean)
    return { question: text, reply: tip && say(tip) }
  }

  const said = readRequest(text, { ...library, ...(session.size && !session.fixed ? { sides: { width: session.size[0], depth: session.size[1] } } : {}) })
  said.adding = /\b(add|another|extra|more|also|second|one more)\b/.test(clean) && !first
  const isNothing = () => !said.pieces.length && !said.size && !said.kind && !said.openings.length && !said.none.length && !said.wallColor && !said.floor && !said.maybeStyle && !said.loose && !said.complete && !said.seating
  if (isNothing()) {
    const tip = tipFor(clean)
    return { question: text, reply: tip ? say(tip) : null }
  }

  const notes = []
  // the walls of a room in the editor were drawn by the user
  if (session.fixed && (said.size || said.openings.length || said.none.length)) {
    const stays = 'You drew this room yourself, so its walls, doors and windows stay as they are. Change them in the plan.'
    Object.assign(said, { size: null, openings: [], none: [] })
    if (isNothing()) return { reply: say(stays) }
    notes.push(stays)
  }
  const wanted = said.pieces.filter((piece) => !piece.not)
  const refused = new Set(said.pieces.filter((piece) => piece.not).map((piece) => piece.type))

  // 1. the room
  const kind = said.kind || session.kind || kindFrom(wanted.map((piece) => piece.type)) || (first ? 'lounge' : null)
  if (first || (said.kind && said.kind !== session.kind && !(session.fixed && session.items.length))) session.kind = kind
  if (said.size) {
    const size = said.size.map((side) => Math.min(feet(45), Math.max(feet(4.5), side)))
    if (said.size.some((side, i) => Math.abs(side - size[i]) > 0.01)) notes.push('I can draw rooms with sides from 5 to 45 feet.')
    Object.assign(session, { size, guessed: said.guessed ? 'side' : null })
    if (said.guessed) notes.push(`You told me one measurement, so I took ${sizeText({ width: size[0], depth: size[1] })} for the whole room. Tell me both sides for an exact plan.`)
  } else if (first && !session.fixed) {
    session.size = normalSize[session.kind].map(feet)
    session.guessed = 'both'
    notes.push(`You did not say how large the room is, so I took a usual ${sizeText({ width: session.size[0], depth: session.size[1] })}. Tell me your real size and I will do it again.`)
  }
  if (said.openings.length || said.none.length) {
    session.none = [...new Set([...session.none.filter((type) => !said.openings.some((o) => o.type === type)), ...said.none])]
    session.openings = addOpenings(session, said, first).filter((o) => !said.none.includes(o.type) || said.openings.includes(o))
  }
  const roomChanged = first || said.size || said.openings.length || said.none.length || (said.kind && said.kind !== old.kind)
  if (!session.fixed && roomChanged) session.plan = planOf(session)

  // 2. its style, walls and floor
  const style = said.style || (first ? said.maybeStyle : null)
  const restyle = style && style !== session.style
  if (style) session.style = style
  if (said.wallColor) session.wallColor = said.wallColor.color
  else if (style || !session.wallColor) session.wallColor = styles[session.style].wall
  if (said.floor) session.floor = { color: said.floor.color, style: said.floor.style }
  else if (style || !session.floor) {
    const { color, style: finish } = styleFloor(session.style)
    session.floor = ['bathroom', 'kitchen'].includes(session.kind) ? { color: '#eceae4', style: 'tiles' } : { color, style: finish }
  }

  // 3. the furniture
  let items = [...session.items]
  if (restyle && items.length) items = items.map((item) => (item.recipe && !item.said ? { ...makeItem(item.sink ? 'sink' : item.type, session, { size: { width: item.width, depth: item.depth, height: item.height } }), key: item.key, flexible: item.flexible, type: item.type, auto: item.auto } : item))
  const changed = []
  const added = []
  const removed = []
  const wishes = session.wishes.map((wish) => ({ ...wish, now: false }))
  const setWish = (who, wish) => {
    const old = wishes.findIndex((one) => one.who === who)
    if (old >= 0) wishes.splice(old, 1)
    wishes.push({ who, ...wish, ...(wish.where ? { said: wish.where } : {}), now: !first })
  }

  for (const [i, piece] of said.pieces.entries()) {
    const kinds = together(piece.type)
    const there = items.filter((item) => kinds.includes(item.type) && (piece.type !== 'sink' || item.sink))
    if (piece.not) {
      const gone = piece.amount > 1 || piece.amount === null || !/\b(a|one|ek|aik)\b/.test(clean) ? there : there.slice(-1)
      const lonely = gone.length === there.length ? belongings[piece.type] || [] : []
      const with_ = items.filter((item) => lonely.includes(item.type))
      items = items.filter((item) => !gone.includes(item) && !with_.includes(item))
      removed.push(...gone)
      continue
    }
    // a sofa set takes the place of the seats that were there
    if (piece.set && !said.pieces.slice(0, i).some((one) => one.set)) items = items.filter((item) => item.type !== 'sofa' && !seats.includes(item.type))
    if (piece.set) there.length = 0
    if (piece.verb === 'replace' && there.length && said.pieces[i + 1] && !piece.done) {
      items = items.filter((item) => !there.includes(item))
      removed.push(...there)
      said.pieces[i + 1].more = true
      continue
    }
    const look = piece.said && Object.keys(shortRecipe(piece.said)).length > 1
    if (there.length && !piece.more && !piece.item && (piece.definite || look || piece.size || piece.wish || piece.verb === 'change' || piece.verb === 'move') && !(piece.amount > there.length)) {
      // about a piece that is already there
      const all = piece.amount === null || piece.plural || there.length === 1 || piece.definite ? there : there.slice(0, 1)
      if (look || piece.size || piece.verb === 'change') {
        items = items.map((item) => (all.includes(item) ? { ...changeItem(item, piece.text, session), said: true } : item))
        changed.push(...all)
      }
      if (piece.wish && !piece.wish.on) setWish(all[0].type, piece.wish)
      session.last = all[0].type
      continue
    }
    const { windows } = roomOf(session)
    const table = items.find((item) => item.type === 'table')
    let amount = piece.amount ?? (piece.type === 'chair' ? (table ? (table.width > 1.45 ? 6 : 4) : 2) : 2)
    if (piece.type === 'curtain') amount = piece.plural || !piece.amount || piece.amount === 1 ? Math.max(1, windows) : piece.amount
    if (there.length && !piece.more) amount -= there.length
    if (amount <= 0) continue
    // chairs that come with the table decide how large it is
    const guests = piece.type === 'table' ? piece.people || said.pieces.slice(i + 1).find((one) => one.type === 'chair' && one.amount > 1)?.amount : null
    const fresh = Array.from({ length: Math.min(12, amount) }, () => ({ ...makeItem(piece.type, session, { ...piece, people: guests }), said: Boolean(look || piece.item), text: piece.text }))
    items.push(...fresh)
    added.push(...fresh)
    if (piece.wish && !piece.wish.on) setWish(fresh[0].type, piece.wish)
    session.last = fresh[0].type
  }

  // "a dining room for 8 people", "seating for 6"
  if (said.seating && !wanted.length) {
    const n = Math.min(12, said.seating)
    const fresh = ['dining', 'kitchen'].includes(session.kind)
      ? [makeItem('table', session, { people: n }), ...Array.from({ length: n }, () => makeItem('chair', session))]
      : [makeItem('sofa', session), ...Array.from({ length: Math.min(6, Math.max(0, n - 3)) }, () => makeItem('armchair', session))]
    const kinds = new Set(fresh.map((item) => item.type))
    items = [...items.filter((item) => !kinds.has(item.type)), ...fresh]
    added.push(...fresh)
  }

  // "make it blue": about the piece that was talked about last
  if (!said.pieces.length && said.loose && !first && !restyle && !said.wallColor && !said.floor) {
    const every = /\b(everything|all|sab|every)\b/.test(clean)
    const target = items.filter((item) => every || item.type === session.last)
    if (target.length && (every ? /[a-z]/.test(said.loose) : true)) {
      items = items.map((item) => (target.includes(item) ? { ...changeItem(item, clean, session), said: true } : item))
      changed.push(...target)
    }
  }

  // 4. what is missing: a whole set, or only the chairs of a table
  const alone = first && !wanted.length
  if (alone || said.complete || /\bfinishing touches\b/.test(clean)) {
    const have = new Set(items.flatMap((item) => together(item.type)))
    const decor = ['curtain', 'picture', 'tablelamp', 'plant', 'rug', 'fan', 'floorlamp', 'pendant', 'vase']
    const set = typicalSet(session.kind, roomOf(session), roomOf(session).windows).filter((type) => !have.has(type === 'sink' ? 'counter' : type) && !refused.has(type) && (alone || !/\bfinishing touches\b/.test(clean) || decor.includes(type)))
    if (alone || /\bfinishing touches\b/.test(clean) || !wanted.length || /\b(complete|everything|full|furnished)\b/.test(clean)) {
      const fresh = set.map((type) => ({ ...makeItem(type, session), auto: true }))
      items.push(...fresh)
      added.push(...fresh)
    }
  }
  session.items = items
  const extra = added.length ? companions(items, session, new Set([...refused, ...(session.refused || [])]), wanted.some((piece) => piece.set && piece.type === 'sofa')) : { out: [], notes: [] }
  session.items = refit({ ...session, items: [...items, ...extra.out] })
  session.refused = [...new Set([...(session.refused || []), ...refused])]
  if (extra.notes.length && !alone) notes.push(`I also added ${list(extra.notes)}.`)
  // a removed piece takes its wishes with it
  const kinds = new Set(session.items.map((item) => item.type))
  session.wishes = wishes.filter((wish) => kinds.has(wish.who) && (!wish.beside || kinds.has(wish.beside)))

  if (!session.items.length) return { session: { ...session, options: [], picked: 0 }, reply: say(`${roomName(session.kind)}, ${sizeText(roomOf(session))}, is empty now. What should be in it?`, { notes, chips: ['Furnish it for me'] }) }

  // 5. the best places for everything
  const real = session.wishes.map((wish) => (wish.where && !['window', 'door', 'corner', 'middle', 'away'].includes(wish.where) ? { ...wish, where: wallOf(wish.where, old.plan ? old : session, wish.who) } : wish))
  const layout = old.options[old.picked]
  const sameSize = (item) => old.items.some((one) => one.key === item.key && ['width', 'depth', 'height'].every((side) => Math.abs(one[side] - item[side]) < 0.001))
  if (layout && !roomChanged && !added.length && !removed.length && !extra.out.length && session.items.every(sameSize) && !said.pieces.some((piece) => piece.wish)) {
    // only the looks are new, everything stays where it is
    const looks = new Map(session.items.map((item) => [item.key, item]))
    session.options = old.options.map((option) => ({ ...option, pieces: option.pieces.map((piece) => ({ ...piece, ...pick(looks.get(piece.key)) })) }))
  } else {
    const moved = new Set(said.pieces.filter((piece) => piece.wish).map((piece) => piece.type))
    const before = layout && !roomChanged ? new Map(layout.pieces.filter((piece) => !moved.has(piece.type)).map((piece) => [piece.key, piece])) : null
    session.options = await arrange(session.plan, session.items, { wishes: real, before })
    session.picked = 0
  }
  session.wishes = real
  // what I added on my own and fits nowhere is forgotten again
  const placed = new Set(session.options.flatMap((option) => option.pieces.map((piece) => piece.key)))
  session.items = session.items.filter((item) => !item.auto || !session.options.length || placed.has(item.key))
  if (!session.options.length) return { reply: say('I could not fit this furniture into the room. Try a larger room or fewer pieces.') }

  // "two armchairs and the desk"
  const names = (some) => {
    const count = new Map()
    const here = new Set(session.options[0].pieces.map((piece) => piece.key))
    for (const item of some) if (!item.auto || here.has(item.key)) count.set(item.type, (count.get(item.type) || 0) + 1)
    const all = [...count].map(([type, n]) => (n > 1 ? plural(n, small(types[type]?.label || type)) : `the ${small(types[type]?.label || type)}`))
    return list(all.length > 5 ? [...all.slice(0, 4), `${all.length - 4} more`] : all)
  }
  const room = `${roomName(session.kind).toLowerCase()}, ${sizeText(roomOf(session))}`
  const title = first
    ? `Here is your ${room}, in ${styleName(session.style)} style.`
    : restyle
      ? `Now in ${styleName(session.style)} style. Pieces you described yourself keep their look.`
      : added.length
        ? `I added ${names(added)}.`
        : removed.length
          ? `I took out ${names(removed)}.`
          : changed.length
            ? `Done: ${list([...new Set(session.items.filter((item) => changed.some((one) => one.key === item.key)).map((item) => small(item.name)))].slice(0, 4))}.`
            : roomChanged
              ? `Your ${room}, arranged again.`
              : said.wallColor || said.floor
                ? 'The room has its new colours.'
                : movedTitle(session)
  return { session, reply: answer(session, { title, notes, before: roomChanged ? null : layout }) }
}

// The word that means a piece of the session in a message: "the wardrobe"
export const wordFor = (item) => small(types[item.type]?.label || item.type)

// "Bedroom" and "12' × 14'"
export const titleOf = (session) => ({ name: roomName(session.kind), size: sizeText(roomOf(session)) })

// ---------- to and from the editor ----------

// The room of a design as a session, to arrange what is already in it. In a
// plan with several rooms it is the one around the piece with the id `near`,
// or else the one with the most furniture. Returns null when the walls do not
// close a room.
//   drawn   the pieces as they stood, by their id
//   rest    what stands in other rooms, it is left alone
export const fromDesign = (design, near) => {
  const { walls, openings, furniture } = design
  const rooms = roomsIn(walls).map((corners) => ({ corners, inside: furniture.filter((piece) => isInside(piece, corners, 0.02)) }))
  if (!rooms.length) return null
  const { corners, inside } = rooms.find((room) => room.inside.some((piece) => piece.id === near)) || rooms.reduce((most, room) => (room.inside.length > most.inside.length ? room : most))
  const room = toRoom({ walls, openings, corners })
  const own = new Set(room.sides.map((side) => side.id))
  const plan = { walls: walls.filter((wall) => own.has(wall.id)), openings: openings.filter((opening) => own.has(opening.wallId)) }
  const items = inside.map((piece) => {
    const recipe = piece.recipe || (!piece.model && standardRecipes[piece.itemId])
    // an artist's model keeps its look in another style, a made piece does not
    return { ...piece, id: piece.itemId, key: piece.id, type: kindOf(piece), lift: piece.lift || 0, flexible: false, said: !recipe, ...(recipe && { recipe }) }
  })
  return {
    ...newSession(),
    plan,
    fixed: true,
    items,
    kind: kindFrom(items.map((item) => item.type)) || readKind(` ${(design.roomName || '').toLowerCase()} `).kind || 'lounge',
    wallColor: design.wallColor,
    floor: { color: design.floorColor, style: design.floorStyle },
    // the room as it is counts as a layout, so a change can keep to it
    options: [{ pieces: items, without: [], spots: [], room, review: analyze({ ...plan, furniture: inside }), score: null, asDrawn: true }],
    drawn: new Map(inside.map((piece) => [piece.id, piece])),
    rest: furniture.filter((piece) => !inside.includes(piece)),
  }
}

// The best places for what is in the room, wherever it stands now
export const rearrange = async (old) => {
  if (!old.items.length) return { session: old, reply: say('There is no furniture in this room yet. What should be in it?', { chips: ['Furnish it for me', 'A bed, a wardrobe and a desk', 'A sofa, two armchairs and a TV'] }) }
  const options = await arrange(old.plan, old.items)
  if (!options.length) return { session: old, reply: say('I found no arrangement for these pieces that is better than yours. Fewer or smaller ones would help.') }
  const session = { ...old, options, picked: 0 }
  return { session, reply: answer(session, { title: options.length > 1 ? `I found ${['', '', 'two', 'three'][options.length]} good ways to arrange it. This is the best one.` : 'This is the best arrangement I found.' }) }
}

// All furniture of the design with a layout in it. Pieces of other rooms stay
// where they are, and so does one the layout has no place for.
export const furnitureWith = (session, layout = session.options[session.picked]) => {
  const placed = layout ? toFurniture(layout) : []
  const here = new Set(placed.map((piece) => piece.id))
  const left = session.items.filter((item) => !here.has(item.key) && session.drawn.has(item.key)).map((item) => session.drawn.get(item.key))
  return [...session.rest, ...left, ...placed]
}

// A layout as the editor stores it (see store/useRoomStore.jsx)
export const toFurniture = (layout) =>
  layout.pieces.map(({ key, id, itemId, kind, name, width, depth, height, model, turn, lift, recipe, colors, x, y, rotation }) => ({
    id: key, itemId: kind || itemId || id, name, width, depth, height, x, y, rotation,
    ...(model && { model }), ...(turn && { turn }), ...(lift && { lift }), ...(recipe && { recipe }), ...(colors && { colors }),
  }))

export const toDesign = (session, layout = session.options[session.picked]) => ({
  projectName: roomName(session.kind), roomName: roomName(session.kind),
  wallColor: session.wallColor, floorColor: session.floor.color, floorStyle: session.floor.style,
  ...session.plan, furniture: layout ? toFurniture(layout) : [],
})

export default talk
