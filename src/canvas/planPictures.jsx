// The pictures the 2D plan is drawn with: every piece of furniture seen from
// above, and the pattern of the floor.
//
// The catalogue's pictures are ready-made files (public/thumbnails/top), so a
// normal plan does not need Three.js. Only a piece that somebody changed or
// made has no such file. Its picture is taken here on the computer, one at a
// time and a moment after the last change, so sliding a slider stays smooth.
// Until a picture is there, the plan shows the piece's last one, or its
// outline.

import catalogue from '../data/furniture.jsx'
import { floorStyleOf } from '../data/finishes.jsx'

export const PICTURE_EDGE = 0.06 // metres around the footprint that are in the picture too
const TILE_METRES = { boards: 1.95, herringbone: 1.8, tiles: 1.8, marble: 1.8, concrete: 2.6, carpet: 0.5 } // see three/floors.jsx
const QUIET = 160 // ms without another change before a picture is taken
const MOST = 120 // pictures that are kept

const items = new Map(catalogue.flatMap((group) => group.items).map((item) => [item.id, item]))
const pictures = new Map() // look -> { image, wide, deep }, or 'none' when it could not be made
const latest = new Map() // piece id -> the last picture it was shown with
const wanted = new Map() // piece id -> { look, piece }, still to be taken
let timer = 0

// Whoever drew something without its picture is told when one arrives. Every
// listener is told once, and asks again if it still misses something.
let listeners = new Set()
const arrived = () => {
  const told = listeners
  listeners = new Set()
  for (const listener of told) listener()
}

const load = async (src) => {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

// Two pieces with the same look share one picture. A model file is stretched
// to its size, and so can its picture be. A made piece is built anew in
// every size: a longer sofa gets another seat, not wider ones.
const lookOf = (piece) => {
  const kind = piece.itemId ?? piece.kind ?? piece.id // a piece in the room, one of My Models, or a catalogue item
  const item = items.get(kind)
  const { recipe, model, colors, turn, width, depth, height } = piece
  const mm = [width, depth, height].map((side) => Math.round((side || 0) * 1000))
  const same = item && !recipe && !colors && model === item.model && (turn || 0) === (item.turn || 0)
  if (same && (model || [item.width, item.depth, item.height].every((side, i) => Math.abs(side * 1000 - mm[i]) < 2))) return item.id
  return JSON.stringify([recipe, model, colors, turn, kind, model ? 0 : mm])
}

const store = (look, picture) => {
  pictures.set(look, picture)
  if (pictures.size > MOST) pictures.delete(pictures.keys().next().value)
}

// wide and deep say how much larger the picture is than the footprint
const take = async (look, piece) => {
  const { width, depth } = items.get(look) || piece
  const spread = { wide: (width + PICTURE_EDGE * 2) / width, deep: (depth + PICTURE_EDGE * 2) / depth }
  try {
    if (items.has(look)) return { image: await load(`/thumbnails/top/${look}.webp`), ...spread }
    const { topOf } = await import('../three/pictureOf.jsx')
    return { image: await load(await topOf(piece)), ...spread }
  } catch {
    return 'none' // the plan shows its outline
  }
}

// takes what is wanted, one after another
const work = async () => {
  timer = 0
  const [id, { look, piece }] = wanted.entries().next().value || [null, {}]
  if (!look) return
  if (!pictures.has(look)) store(look, await take(look, piece))
  if (wanted.get(id)?.look === look) wanted.delete(id)
  arrived()
  if (wanted.size && !timer) timer = setTimeout(work, 0)
}

// The picture of a piece from above, or null while there is none. done is
// called when it has arrived, so the plan can be drawn again.
export const topPicture = (piece, done) => {
  const look = lookOf(piece)
  const id = piece.id ?? look
  const picture = pictures.get(look)
  if (picture) {
    if (picture !== 'none') latest.set(id, picture)
    return picture === 'none' ? null : picture
  }
  listeners.add(done)
  if (wanted.get(id)?.look !== look) {
    wanted.set(id, { look, piece })
    // the ready-made ones can be fetched at once and all together
    if (items.has(look)) {
      take(look).then((picture) => {
        store(look, picture)
        if (wanted.get(id)?.look === look) wanted.delete(id)
        arrived()
      })
    } else {
      clearTimeout(timer)
      timer = setTimeout(work, QUIET)
    }
  }
  return latest.get(id) || null
}

// The floor's pattern in its colour: { image, metres }. The files are
// painted around white (three/floors.jsx), so laying the colour over them
// colours the whole pattern.
const tiles = new Map() // finish -> image
const floors = new Map() // finish and colour -> canvas
export const floorPicture = (design, done) => {
  const style = floorStyleOf(design)
  const tile = tiles.get(style)
  if (!tile) {
    listeners.add(done)
    if (tile === undefined) {
      tiles.set(style, null)
      load(`/thumbnails/floors/${style}.webp`)
        .then((image) => {
          tiles.set(style, image)
          arrived()
        })
        .catch(() => {}) // the floor is drawn in its plain colour
    }
    return null
  }
  const key = style + design.floorColor
  if (!floors.has(key)) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = tile.naturalWidth
    const ctx = canvas.getContext('2d')
    ctx.drawImage(tile, 0, 0)
    ctx.globalCompositeOperation = 'multiply'
    ctx.fillStyle = design.floorColor
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    if (floors.size > 12) floors.clear() // a colour picker tries many
    floors.set(key, canvas)
  }
  return { image: floors.get(key), metres: TILE_METRES[style], turned: style === 'herringbone' }
}

// For a picture that is saved: waits until everything it needs is there
export const allPictures = (design) =>
  new Promise((resolve) => {
    const giveUp = setTimeout(resolve, 12000)
    const check = () => {
      const missing = design.furniture.filter((piece) => !pictures.has(lookOf(piece)))
      const floor = tiles.get(floorStyleOf(design))
      for (const piece of missing) topPicture(piece, check)
      if (!floor) floorPicture(design, check)
      if (missing.length || !floor) return
      clearTimeout(giveUp)
      resolve()
    }
    check()
  })
