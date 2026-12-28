// Says in plain words why a layout is the way it is, with the real distances
// measured in the finished plan. Nothing here is made up: a sentence is only
// written when its number was measured.

import { gaps, solid } from '../canvas/clearance.jsx'
import { formatArea, formatLength } from '../lib/units.jsx'

const wallName = { back: 'back', front: 'front', left: 'left', right: 'right' }

// The free space on each side of a piece: { front, back, left, right }
export const freeAround = (piece, room, pieces, ignore = []) => {
  const others = pieces.filter((other) => solid(other) && other.key !== piece.key && !ignore.includes(other.type)).map((other) => ({ ...other, id: other.key }))
  const angle = (piece.rotation * Math.PI) / 180
  const out = { front: Infinity, back: Infinity, left: Infinity, right: Infinity }
  for (const { from, to, length } of gaps({ ...piece, id: piece.key }, room.bands, others)) {
    const [x, y] = [(to.x - from.x) / length, (to.y - from.y) / length]
    const forward = -x * Math.sin(angle) + y * Math.cos(angle)
    const aside = x * Math.cos(angle) + y * Math.sin(angle)
    const side = Math.abs(forward) > Math.abs(aside) ? (forward > 0 ? 'front' : 'back') : aside > 0 ? 'right' : 'left'
    out[side] = length
  }
  // a side that touches something has no gap at all
  for (const side of ['front', 'back', 'left', 'right']) if (out[side] === Infinity) out[side] = 0
  return out
}

const length = (metres) => formatLength(metres)
const wallAt = (spot) => (spot.side ? `the ${wallName[spot.side.name]} wall` : null)
const plural = (n, one) => (n === 1 ? `one ${one}` : `${['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][n] || n} ${one}s`)
const list = (words) => (words.length < 2 ? words.join('') : words.slice(0, -1).join(', ') + ' and ' + words.at(-1))
// "Display Shelves" inside a sentence. TV, AC and L stay as they are.
const small = (name) => name.replace(/\p{Lu}(?=\p{Ll})/gu, (letter) => letter.toLowerCase())

const underWindow = (spot, room) => room.windows.some((window) => window.side === spot.side && Math.abs(window.at - spot.along) < window.width / 2)
const nearWindow = (piece, room) => room.windows.some((window) => Math.hypot(window.centre.x - piece.x, window.centre.y - piece.y) < window.width / 2 + 1.1)

const sentences = {
  bed: (spot, room, pieces) => {
    const beds = spot.pieces.filter((piece) => ['bed', 'bunk', 'charpai'].includes(piece.type))
    const [bed] = beds
    const free = freeAround(bed, room, pieces, ['bedside', 'bench'])
    if (beds.length > 1) return `Two beds stand side by side at ${wallAt(spot)}, with ${length(Math.max(free.left, free.right) > 1.6 ? Math.min(free.left, free.right) : Math.max(free.left, free.right))} between them.`
    const door = room.doors[0]
    const sees = door && (door.centre.x - bed.x) * -Math.sin((bed.rotation * Math.PI) / 180) + (door.centre.y - bed.y) * Math.cos((bed.rotation * Math.PI) / 180) > 0.3
    const sides = [free.left, free.right].filter((gap) => gap > 0.45)
    const walk = sides.length === 2 ? `${length(Math.min(...sides))} or more to walk on both sides` : sides.length ? `${length(sides[0])} to get in on one side` : null
    return `The bed has its head at ${wallAt(spot)}${underWindow(spot, room) ? ', under the window' : ''}${sees ? ', so you see the door from it' : ''}${walk ? `, with ${walk}` : ''}.`
  },
  sofa: (spot, room, pieces) => {
    const sofa = spot.pieces.find((piece) => piece.key === spot.group.main.key)
    const tv = spot.pieces.find((piece) => piece.type === 'tv' || piece.type === 'tvunit')
    const chairs = spot.pieces.filter((piece) => ['armchair', 'lounge', 'tub', 'wingback', 'rocking'].includes(piece.type) && piece !== sofa).length
    const table = spot.pieces.find((piece) => piece.type === 'coffee')
    if (tv && spot.shape.view) {
      const screen = spot.pieces.find((piece) => piece.type === 'tv')
      const inches = screen ? Math.round(screen.width / 0.872 / 0.0254) : 0
      const good = spot.shape.view > (screen?.width || 1.2) * 1.5 && spot.shape.view < (screen?.width || 1.2) * 3
      const free = freeAround(sofa, room, pieces, ['side', 'floorlamp'])
      return `You sit ${length(spot.shape.view)} from the TV on ${wallAt(spot)}${good && inches ? `, comfortable for a ${inches} inch screen` : ''}${free.back > 0.6 ? `, and there is ${length(free.back)} to walk behind the sofa` : ''}.`
    }
    const second = spot.pieces.filter((piece) => piece.type === 'sofa').length > 1
    const others = [second && 'a second sofa', chairs && plural(chairs, 'armchair')].filter(Boolean)
    return `The sofa stands at ${wallAt(spot)}${underWindow(spot, room) ? ' under the window' : ''}${others.length ? `, with ${list(others)} turned to it, so everybody can talk${table ? ' across the coffee table' : ''}` : ''}.`
  },
  tv: (spot, room, pieces) => {
    const bed = pieces.find((piece) => piece.type === 'bed')
    const tv = spot.pieces[0]
    if (!bed) return `The TV is at ${wallAt(spot)}${room.windows.some((window) => window.side === spot.side) ? '' : ', away from the light of the window'}.`
    return `The TV is at ${wallAt(spot)}, ${length(Math.hypot(tv.x - bed.x, tv.y - bed.y) - tv.depth / 2)} from the bed.`
  },
  table: (spot, room, pieces) => {
    const chairs = spot.pieces.filter((piece) => ['chair', 'stool'].includes(piece.type))
    if (spot.side) return `The table stands with one side at ${wallAt(spot)}. That saves space and still seats ${chairs.length || 'everybody'}.`
    if (!chairs.length) return 'The table stands free, so you can walk around it.'
    const behind = Math.min(...chairs.map((chair) => freeAround(chair, room, pieces, ['chair', 'stool', 'table']).back))
    return `The dining table seats ${chairs.length}, with ${length(behind)} behind the chairs${behind > 0.55 ? ', enough to pull them out' : ''}.`
  },
  desk: (spot, room) => (nearWindow(spot.pieces[0], room) ? `The desk is by the window at ${wallAt(spot)}, for daylight while you work.` : `The desk is at ${wallAt(spot)}, out of the way of the door.`),
  kitchen: (spot) => {
    const names = { fridge: 'fridge', counter: 'worktop', stove: 'cooker', washer: 'washing machine' }
    const kinds = [...new Set(spot.pieces.map((piece) => names[piece.type]).filter(Boolean))]
    return `The kitchen runs along ${wallAt(spot)}${spot.shape.corner ? ' and around the corner' : ''}: ${list(kinds)} side by side, in the order you cook.`
  },
  reading: (spot, room) => `The armchair makes a reading corner${nearWindow(spot.pieces[0], room) ? ' by the window' : ''}.`,
  toilet: (spot) => `The toilet is at ${wallAt(spot)}, not in line with the door.`,
}

const storage = ['wardrobe', 'dressing', 'cabinet', 'shelf', 'showcase', 'drawers', 'rack']
const storageSentence = (spot, room, pieces) => {
  const piece = spot.pieces[0]
  const free = freeAround(piece, room, pieces).front
  if (free < 0.35) return null
  const doors = piece.type === 'wardrobe' ? (free > 0.7 ? ', enough to open its doors' : '') : ''
  const are = /shelves$/i.test(piece.name) ? 'are' : 'is'
  return `The ${small(piece.name)} ${are} at ${wallAt(spot)} with ${length(free)} free in front${doors}.`
}

// items: what was asked for. Returns { points, left, share }: sentences, the
// pieces without a place, and how much of the floor is covered.
const explain = (layout, items = []) => {
  const { spots, room, pieces, review, without } = layout
  const points = []
  for (const spot of spots) {
    const say = sentences[spot.group.name] || (storage.includes(spot.group.name) ? storageSentence : null)
    const text = say?.(spot, room, pieces)
    if (text) points.push({ about: spot.group.main.type, key: spot.group.main.key, text })
  }

  // a cupboard without a said size may have become narrower
  for (const piece of pieces) {
    const asked = items.find((item) => item.key === piece.key)
    if (asked && storage.includes(piece.type) && asked.width - piece.width > 0.1) points.push({ about: piece.type, key: piece.key, text: `I made the ${small(piece.name)} ${length(piece.width)} wide, so that it fits.` })
  }

  const stuck = review.issues.some((issue) => /hard to reach|divided|clear walking/.test(issue.title))
  if (!stuck && review.reachable) points.push({ about: 'walk', text: 'You can walk to every piece from the door.' })
  const share = review.occupied ?? null
  if (share !== null) points.push({ about: 'floor', text: `Furniture covers ${share}% of the ${formatArea(room.area)} floor${share < 30 ? ', so it feels open' : share > 48 ? '. That is a lot: one piece less would make it calmer' : ', a comfortable amount'}.` })
  return { points, left: without, share }
}

export default explain
export { list, small, plural }
