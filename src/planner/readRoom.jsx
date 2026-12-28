// Finds what a sentence says about the room itself: what kind of room it is,
// how large, where its door and windows are, and the colour of its walls and
// floor. Every reader takes its words out of the text, so the furniture
// reader (readRequest.jsx) does not trip over them.

import { feet } from '../lib/units.jsx'
import { floors } from '../data/finishes.jsx'
import dictionary, { nameOfColor } from '../maker/words.jsx'
import { mixColor, readMeanings } from '../maker/readWords.jsx'
import { CORNER, DOOR, MIDDLE, ROOM, WINDOW, opposite, roomKinds, wallWords } from './roomWords.jsx'

const INCH = 0.0254
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))

// Is there a piece of furniture among these words? "9 x 12 rug" is not a room.
export const hasNoun = (text) => {
  const words = text.trim().split(/\s+/)
  for (let i = 0; i < words.length; i++) {
    for (let n = Math.min(3, words.length - i); n > 0; n--) {
      const phrase = words.slice(i, i + n).join(' ')
      if ([phrase, phrase.replace(/s$/, ''), phrase.replace(/es$/, '')].some((p) => p !== 'tub' && p !== 'bath' && dictionary.get(p)?.some((m) => m.type))) return true
    }
  }
  return false
}

// ---------- the kind of room ----------

export const readKind = (text) => {
  for (const [kind, , words] of roomKinds) {
    for (const word of words) {
      // "kitchen table" and "office chair" are furniture, not rooms. Only
      // the last word counts: the TV of a "TV lounge" is no furniture here
      const found = [...text.matchAll(new RegExp(`\\b${word}\\b`, 'g'))].find((match) => {
        const next = text.slice(match.index + word.length).trim().split(/\s+/)[0]
        return !next || !hasNoun(word.split(' ').at(-1) + ' ' + next.replace(/[^a-z]/g, '')) || /room$|hall$|kamra$/.test(word)
      })
      if (found) return { kind, rest: text.slice(0, found.index) + ' room ' + text.slice(found.index + word.length) }
    }
  }
  return { kind: null, rest: text }
}

// ---------- its size ----------

const FEET = "feet|foot|ft|fit|futt|fut|'"
const IN = 'inches|inchs|inch|in|"|\'\''
const METRE = 'meters|metres|meter|metre|mtr|m'
const LENGTH = `(\\d+(?:\\.\\d+)?)(?:\\s*(${FEET}|${METRE}|cm)(?![a-z]))?(?:\\s*(?:and\\s*)?(\\d+(?:\\.\\d+)?)\\s*(?:${IN})(?![a-z]))?`
const isMetre = (unit) => new RegExp(`^(${METRE})$`).test(unit || '')

const inMetres = (value, unit, inch) => (isMetre(unit) ? +value : unit === 'cm' ? +value / 100 : feet(+value) + (+inch || 0) * INCH)
const pairOf = ([a, ua, ia], [b, ub, ib]) => {
  let unit = ua || ub
  // without a unit: nobody has a room of 4 by 3 feet, so that is in metres
  if (!unit) unit = Math.max(+a, +b) <= 7.5 ? 'm' : Math.max(+a, +b) > 90 ? 'cm' : 'ft'
  return [inMetres(a, ua || unit, ia), inMetres(b, ub || unit, ib)]
}

const LONG = 'long|length|lamba|lambi|lambai|lengthwise'
const WIDE = 'wide|width|broad|breadth|chaura|chauri|chaurai|chora|chori|deep|depth'

// Returns { size: [width, depth] | null, rest, guessed } in metres. guessed is
// true when only one side was said.
export const readSize = (text) => {
  const clause = (index) => text.slice(0, index).split(/[,;]|\band\b|\baur\b/).at(-1)
  // the size of a piece of furniture stands right beside its name
  const isPiece = (match) => {
    const after = text.slice(match.index + match[0].length).split(/[,;]/)[0].trim().split(/\s+/).slice(0, 4).join(' ')
    const before = clause(match.index)
    if (/^(size |sized )?(room|kamra|space|area|hall)/.test(after)) return false
    const { kind, rest } = readKind(before)
    if (!hasNoun(rest) && (kind || ROOM.test(before))) return false
    // "a desk in my office 10 by 12": what stands closest counts
    if (kind && /\broom\s*(?:is|of|hai|size)?\s*$/.test(rest)) return false
    if (hasNoun(after.split(/\b(with|and|room|aur|mein|main|for|where|i|we)\b/)[0])) return true
    return hasNoun(before) && !ROOM.test(before)
  }
  const cut = (...matches) => matches.reduce((rest, match) => rest.replace(match[0], ' room , '), text)

  for (const match of text.matchAll(new RegExp(`${LENGTH}\\s*(?:x|×|\\*|by|ba|into|cross)\\s*${LENGTH}(?:\\s*(?:x|×|by)\\s*\\d+(?:\\.\\d+)?)?(?:\\s*(?:${FEET}|${METRE})(?![a-z]))?`, 'g'))) {
    const pair = pairOf([match[1], match[2], match[3]], [match[4], match[5], match[6]])
    if (isPiece(match) || Math.max(...pair) < 1.5) continue
    return { size: pair, rest: cut(match) }
  }

  const sided = (words) => {
    const number = text.match(new RegExp(`${LENGTH}\\s*(?:in\\s+)?(?:${words})\\b`)) || null
    if (number && !isPiece(number)) return number
    const word = text.match(new RegExp(`\\b(?:${words})\\s*(?:is|of|=|:|hai|about|around)?\\s*${LENGTH}`))
    return word && !isPiece(word) ? word : null
  }
  const [long, wide] = [sided(LONG), sided(WIDE)]
  if (long && wide && long.index !== wide.index) return { size: pairOf(long.slice(1, 4), wide.slice(1, 4)), rest: cut(long, wide) }

  const area = text.match(/(\d+(?:\.\d+)?)\s*(sq\.?\s*(?:ft|feet|foot|fit)|square\s*(?:feet|foot|ft|fit)|sqft|sq\.?\s*m\b|sqm|square\s*met(?:er|re)s?|m2)/)
  if (area) {
    const real = +area[1] * (/m/.test(area[2].replace('from', '')) ? 1 : 0.092903)
    const depth = Math.sqrt(real / 1.2)
    return { size: [depth * 1.2, depth], rest: cut(area), guessed: true }
  }

  const square = text.match(new RegExp(`${LENGTH}\\s*(?:square|sqaure)\\b`))
  if (square && !isPiece(square)) return { size: [inMetres(...square.slice(1, 4)), inMetres(...square.slice(1, 4))], rest: cut(square) }

  const one = long || wide || [...text.matchAll(new RegExp(`${LENGTH}`, 'g'))].find((match) => match[2] && inMetres(...match.slice(1, 4)) > 2.4 && ROOM.test(clause(match.index)) && !isPiece(match))
  if (one) {
    const side = inMetres(...one.slice(1, 4))
    if (side > 2) return { size: wide && !long ? [side * 1.2, side] : [side, side * 0.82], rest: cut(one), guessed: true }
  }
  return { size: null, rest: text }
}

// ---------- doors and windows ----------

const wallIn = (text, sizes) => {
  if (/\blong(er|est)? (wall|side)\b/.test(text)) return sizes.width >= sizes.depth ? 'back' : 'left'
  if (/\bshort(er|est)? (wall|side)\b/.test(text)) return sizes.width >= sizes.depth ? 'left' : 'back'
  const names = Object.entries(wallWords)
  // "on the left side of the back wall": the one right before "wall" counts
  const direct = names.find(([, words]) => new RegExp(`\\b(${words})( side)?( ki| wali)? (wall|deewar|dewar|diwar)\\b`).test(text))
  if (direct) return direct[0]
  const first = names.map(([name, words]) => [name, text.search(new RegExp(`\\b(${words})\\b`))]).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1])[0]
  return first?.[0] || null
}

const placeIn = (text, wall) => {
  if (MIDDLE.test(text)) return 'middle'
  const [others] = [Object.entries(wallWords).filter(([name]) => name !== wall && name !== opposite[wall])]
  const end = others.find(([, words]) => new RegExp(`\\b(${words})\\b`).test(text))
  if (end) return end[0]
  return CORNER.test(text) ? 'corner' : null
}

const numbers = { one: 1, a: 1, single: 1, ek: 1, aik: 1, two: 2, do: 2, both: 2, double: 2, three: 3, teen: 3 }

// Doors and windows are described in parts of the sentence without any
// furniture in it: "bed near the window" is a wish about the bed. Returns
// { openings: [{ type, wall, at, width, count }], none, rest }.
export const readOpenings = (text, sizes = { width: 1.2, depth: 1 }) => {
  const openings = []
  const none = []
  // "a door and a window on the left wall" are two; "window opposite the
  // door" is one
  const parts = text.split(/([,;]|\band\b|\baur\b|\bplus\b|\balso\b|\bwhile\b|\bbut\b)/)
  let last = null
  let waiting = [] // named without a wall yet
  for (let i = 0; i < parts.length; i += 2) {
    const part = parts[i]
    const [door, window] = [part.search(DOOR), part.search(WINDOW)]
    if (door < 0 && window < 0) {
      // "a window at the back and front": the second wall belongs to it too
      const wall = last && !hasNoun(part) && part.trim().split(/\s+/).length < 5 && !/\b(wall|walls)\b.*\b(color|colour|paint)/.test(part) ? wallIn(part, sizes) : null
      if (wall && last.wall && last.wall !== wall && !/colou?r|paint|white|cream|grey|beige/.test(part)) {
        openings.push({ ...last, wall, at: placeIn(part, wall), count: 1 })
        parts[i] = ' '
      }
      continue
    }
    if (hasNoun(part.replace(DOOR, ' ').replace(WINDOW, ' ')) || /\b(sliding|glass|mirror|\d+|two|three|four|double) doors?\b(?! (on|at|in|to|is|near))/.test(part)) {
      last = null
      continue
    }
    const type = door >= 0 && (window < 0 || door < window) ? 'door' : 'window'
    parts[i] = ' '
    if (/\b(no|without|bina|baghair|nahi|not any)\b/.test(part)) {
      none.push(type)
      continue
    }
    const width = part.match(new RegExp(`${LENGTH}`))
    const real = width?.[2] ? inMetres(...width.slice(1, 4)) : null
    const count = clamp(+(part.match(/\b(\d)\s+(?:windows?|doors?|khirki|big|small|large)/)?.[1] || numbers[part.match(/\b(one|two|three|both|double|do|teen|ek|aik)\b/)?.[1]] || 1), 1, 3)
    const about = /\b(opposite|facing|across|in front of|samne)\b/.test(part)
    const other = type === 'door' ? window : door
    const spot = { type, count, ...(real && real < 6 ? { width: real } : {}), ...(/\b(big|large|wide|huge|bari|bara)\b/.test(part) && !real ? { big: true } : {}), ...(/\b(small|choti|chota|chhoti|little)\b/.test(part) && !real ? { small: true } : {}) }
    if (other >= 0 && about) spot.wall = 'opposite'
    else if (other >= 0 && /\bsame\b/.test(part)) spot.wall = 'same'
    else {
      const wall = wallIn(part, sizes)
      spot.wall = wall
      spot.at = wall ? placeIn(part, wall) : CORNER.test(part) ? 'corner' : null
    }
    openings.push(spot)
    // "a door and window on the front wall" gives both that wall
    if (spot.wall && waiting.length && parts[i - 1] !== ',') for (const earlier of waiting) earlier.wall = spot.wall
    waiting = spot.wall ? [] : [...waiting, spot]
    last = spot
  }

  // now that all are known: which wall is opposite the door?
  const doorWall = openings.find((o) => o.type === 'door' && !['opposite', 'same', null].includes(o.wall))?.wall
  const windowWall = openings.find((o) => o.type === 'window' && !['opposite', 'same', null].includes(o.wall))?.wall
  for (const o of openings) {
    const base = o.type === 'door' ? windowWall || 'back' : doorWall || 'front'
    if (o.wall === 'opposite') o.wall = opposite[base]
    if (o.wall === 'same') o.wall = base
  }
  return { openings, none, rest: parts.join(' ') }
}

// ---------- walls and floor ----------

const floorWords = [
  [/\bherring ?bone\b/, 'Oak Herringbone'], [/\b(dark wood(en)?|walnut)\b/, 'Walnut'], [/\b(marble|sangemarmar)\b/, 'Marble'], [/\b(white tiles?|white tiled|ceramic|porcelain)\b/, 'White Tile'],
  [/\b(dark|black|slate) ?(tiles?|tiled)?\b/, 'Dark Slate'], [/\b(tiles?|tiled)\b/, 'Grey Tile'], [/\b(concrete|cement)\b/, 'Concrete'], [/\b(carpet|carpeted)\b/, 'Wool Carpet'], [/\b(wood|wooden|oak|parquet|laminate|planks?|boards?)\b/, 'Light Oak'],
]

export const readFinishes = (text) => {
  let rest = text
  let [wallColor, floor] = [null, null]
  const parts = text.split(/([,;]|\band\b|\baur\b|\bwith\b)/)
  parts.forEach((part, i) => {
    if (i % 2) return
    if (/\b(floors?|flooring|farsh|tiles|tiled)\b/.test(part) && !hasNoun(part.replace(/\bfloor (lamp|light|mirror|mat)\b/, 'lamp').replace(/\b(marble|carpet|mat)\b/g, ' '))) {
      const known = floorWords.find(([words]) => words.test(part))
      const said = floors.find(({ name }) => name === (known?.[1] || 'Light Oak'))
      if (known) {
        floor = { name: said.name, color: said.color, style: said.style }
        rest = rest.replace(part, ' ')
      }
      return
    }
    if (/\b(walls?|deewar|deewaron|deewarain|paint(ed)?|wallpaper)\b/.test(part) && !hasNoun(part)) {
      const { out } = readMeanings(part)
      let shade = null
      for (const { meanings } of out) {
        shade = meanings.find((m) => m.shade)?.shade || shade
        const color = meanings.find((m) => m.color && !m.material)
        if (!color) continue
        // paint on a whole wall is softer than the same colour on a cushion
        const strong = shade === 'dark' ? color.color : mixColor(color.color, '#f4efe6', color.color === '#f1efe9' ? 0 : 0.38)
        wallColor = { color: strong, name: nameOfColor(color.color) }
        rest = rest.replace(part, ' ')
      }
    }
  })
  return { wallColor, floor, rest }
}
