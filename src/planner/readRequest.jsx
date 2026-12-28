// Reads a message about a room: what should be in it, what should go, what
// should look different, and where things should stand.
//
//   "My bedroom is 14 by 12 feet. A king size bed, a white wardrobe with 3
//    doors, two bedside tables and a desk near the window. No TV."
//
// Like the furniture reader (maker/readWords.jsx) this is a small program
// with a dictionary and not an AI: it is free, works at once and without
// internet, and never invents a piece nobody asked for.

import dictionary from '../maker/words.jsx'
import readWords, { guess, tidy } from '../maker/readWords.jsx'
import types from '../maker/types.jsx'
import { completeRecipe, fitSize } from '../maker/recipe.jsx'
import { readFinishes, readKind, readOpenings, readSize } from './readRoom.jsx'
import { wallWords } from './roomWords.jsx'
import { readStyle } from './styles.jsx'
import kindOf from './kinds.jsx'

// ---------- names of furniture ----------

const nouns = new Map()
for (const [phrase, meanings] of dictionary) {
  const type = meanings.find((m) => m.type)?.type
  if (type) nouns.set(phrase, type)
}
// These mean something else when a whole room is described
for (const word of ['light', 'frame', 'art', 'canvas', 'hob', 'burner', 'palm', 'dressing', 'library', 'king size', 'queen size', 'sink', 'bathroom sink', 'kitchen sink', 'sink unit', 'low table', 'tubs']) nouns.delete(word)
for (const [word, type] of Object.entries({
  lights: 'pendant', lighting: 'pendant', sink: 'sink', 'kitchen sink': 'sink', 'sink unit': 'sink', 'bathroom sink': 'basin', mattress: 'bed', 'king size bed': 'bed', matress: 'bed',
  'study table': 'desk', 'almirahs': 'wardrobe', beds: 'bed', paintings: 'picture', 'gas cooker': 'stove', 'fire place': 'cabinet', books: 'shelf', 'dining chair': 'chair', seater: 'sofa',
})) nouns.set(word, type)

// "sofa set": more than one piece
const sets = { 'sofa set': 'sofa', 'sofas set': 'sofa', 'seating set': 'sofa', 'bed set': 'bed', 'bedroom set': 'bed', 'bedroom furniture': 'bed', 'dining set': 'dining', 'dining table set': 'dining', 'dining table and chairs': 'dining' }

// Catalogue pieces with a look of their own. "A chesterfield" means that one.
const special = ['chesterfield', 'black-leather-couch', 'brown-leather-sofa', 'antique-wardrobe', 'classic-wardrobe', 'red-door-wardrobe', 'glass-panel-wardrobe', 'luxury-wardrobe', 'kids-wardrobe', 'dining-table-industrial', 'plastic-chair', 'tulip-table', 'day-bed', 'wooden-cupboard', 'steel-shelves', 'display-shelves', 'marble-coffee-table', 'cane-armchair']

const WORD = /[\p{L}\p{M}\d.'"]+|[,;]/gu
const BREAKS = new Set([',', ';', 'and', 'aur', 'plus', 'also', 'then', 'or', 'but'])
const singular = (word) => word.replace(/(ch|sh|x|ss)es$/, '$1').replace(/ies$/, 'y').replace(/([^s])s$/, '$1')

const nounAt = (words, i, own) => {
  for (let n = Math.min(5, words.length - i); n > 0; n--) {
    const part = words.slice(i, i + n)
    if (n > 1 && part.some((word) => word === ',' || word === ';')) continue
    const phrases = [part.join(' '), [...part.slice(0, -1), singular(part.at(-1))].join(' ')]
    for (const phrase of phrases) {
      if (own.has(phrase)) return { length: n, phrase, item: own.get(phrase), type: kindOf(own.get(phrase)) }
      if (Object.hasOwn(sets, phrase)) return { length: n, phrase, set: sets[phrase], type: { sofa: 'sofa', bed: 'bed', dining: 'table' }[sets[phrase]] }
      if (nouns.has(phrase)) return { length: n, phrase, type: nouns.get(phrase), plural: part.at(-1) !== singular(part.at(-1)) }
    }
  }
  return null
}

// ---------- where something should stand ----------

const THE = '(?: the| my| a| an| one of the| both| each)?'
const WALLS = Object.entries(wallWords).map(([name, words]) => [name, new RegExp(`^(?:${words})$`)])
const wallNamed = (word) => WALLS.find(([, words]) => words.test(word))?.[0] || { long: 'long', longer: 'long', longest: 'long', short: 'short', shorter: 'short', shortest: 'short', other: 'other', another: 'other', different: 'other', opposite: 'other' }[word]
const anyWall = `${Object.values(wallWords).join('|')}|long|longer|longest|short|shorter|shortest|other|another|different|opposite`

const places = [
  [new RegExp(`^(?:away from|far from|far away from|not near|not close to|not too close to)${THE} (?:main )?(?:door|entrance|entry)`), () => ({ where: 'away' })],
  [new RegExp(`^(?:opposite|opposite to|facing|across from|across|in front of)${THE} (?:main )?(?:door|entrance|entry)`), () => ({ where: 'opposite door' })],
  [new RegExp(`^(?:right |just |directly )?(?:near|next to|close to|beside|besides|by|under|underneath|below|beneath|at|in front of|facing|towards|against|along|opposite|to|on|with|behind)(?: to)?${THE} (?:big |large |small |main )?(?:windows?|khirki|balcony)(?: side)?`), () => ({ where: 'window' })],
  [new RegExp(`^(?:near|next to|close to|beside|besides|by|behind|at)(?: to)?${THE} (?:main )?(?:door|entrance|entry)`), () => ({ where: 'door' })],
  [new RegExp(`^(?:in|into|at|to|on)${THE}(?: (?:far|empty|other|${Object.values(wallWords).join('|')})){0,2} corners?(?: of the room)?`), () => ({ where: 'corner' })],
  [/^(?:in|at|to|into|on)(?: the)? (?:middle|centre|center)(?: of (?:the )?(?:room|wall))?/, () => ({ where: 'middle' })],
  [new RegExp(`^(?:on|at|against|along|to|near|by|next to|towards|from|in)${THE} (${anyWall})(?: hand)?(?: side)?(?: of (?:the )?room)? (?:wall|deewar|side)`), (match) => ({ where: wallNamed(match[1]) })],
  [new RegExp(`^(?:on|to|at)(?: the| my)? (left|right)(?: hand)?(?: side)?(?=$| ,| ;| and| of the room)`), (match) => ({ where: match[1] })],
  // the Urdu way around: "khirki ke paas", "left wall par"
  [/^(?:khirki|khidki|window) (?:ke|k|ki) (?:paas|pas|sath|saath|neeche|samne|taraf|side)/, () => ({ where: 'window' })],
  [/^(?:darwaze|darwazay|darwaza|door) (?:ke|k|ki) (?:paas|pas|sath|saath)/, () => ({ where: 'door' })],
  [/^(?:darwaze|darwazay|darwaza|door) (?:ke|k) samne/, () => ({ where: 'opposite door' })],
  [/^(?:ek |aik )?(?:kone|konay|koney|corner) (?:mein|me|mai|main|par|pe)/, () => ({ where: 'corner' })],
  [/^(?:beech|bich|darmiyan|center|centre|middle) (?:mein|me|mai|main)/, () => ({ where: 'middle' })],
  [new RegExp(`^(${anyWall}) (?:wall|deewar|dewar|side|taraf|haath)(?: (?:par|pe|per|mein|me|ki taraf|ke sath|ke saath))?`), (match) => ({ where: wallNamed(match[1]) })],
]
const OPPOSITE = /^(?:opposite|opposite to|facing|in front of|across from|across)(?: to| from)?(?: the| my| a)? /
const BESIDE = /^(?:near|next to|close to|beside|besides|by|around|behind|along with|(?:on|at|to) (?:both|either|each|one|the|the left|the right) sides? of|(?:on|to) the (?:left|right) of|at the (?:foot|end) of)(?: the| my| both| a)? /
const ON = /^(?:on|on top of|upon|over|above)(?: the| my| a| each| both)? /
const tables = ['table', 'desk', 'side', 'bedside', 'console', 'dressing', 'drawers', 'cabinet', 'tvunit', 'coffee']

const count = (text) => text.trim().split(/\s+/).length
const placeAt = (words, i, own) => {
  const rest = words.slice(i, i + 12).join(' ')
  for (const [prefix, make] of [[OPPOSITE, (type) => ({ beside: type, opposite: true })], [BESIDE, (type) => ({ beside: type })], [ON, (type) => ({ on: type })]]) {
    const match = rest.match(prefix)
    if (!match) continue
    const start = i + count(match[0])
    const noun = nounAt(words, start, own)
    if (noun && (prefix !== ON || tables.includes(noun.type) || ['sofa', 'bed'].includes(noun.type))) return { length: count(match[0]) + noun.length, wish: make(noun.type) }
  }
  const same = rest.match(/^(opposite|facing|in front of|near|next to|close to|beside|by|behind)(?: to)? (?:it|them|that)\b/)
  if (same) return { length: count(same[0]), wish: { beside: 'it', ...(/^(opposite|facing|in front)/.test(same[1]) ? { opposite: true } : {}) } }
  for (const [pattern, make] of places) {
    const match = rest.match(pattern)
    if (match && match[0]) return { length: count(match[0]), wish: make(match) }
  }
  // "bed ke samne"
  const noun = nounAt(words, i, own)
  if (noun && /^(ke|k) (samne|paas|pas|sath|saath|barabar)\b/.test(words.slice(i + noun.length, i + noun.length + 2).join(' '))) {
    return { length: noun.length + 2, wish: { beside: noun.type, opposite: words[i + noun.length + 1] === 'samne' } }
  }
  return null
}

// ---------- how many ----------

const numbers = { a: 1, an: 1, one: 1, ek: 1, aik: 1, single: 1, two: 2, do: 2, pair: 2, couple: 2, both: 2, three: 3, teen: 3, four: 4, char: 4, chaar: 4, five: 5, paanch: 5, panch: 5, six: 6, chay: 6, chhe: 6, seven: 7, eight: 8, aath: 8, ten: 10 }
const FEATURE = /^(seaters?|seats?|persons?|people|log|doors?|drawers?|shelves|shelf|tiers?|pillows?|cushions?|feet|foot|ft|fit|inch|inches|in|cm|m|meters?|metres?|x|by|'|"|legs?|pat|daraz|khane|sided?)$/
const amountOf = (word) => (/^\d+$/.test(word) ? +word : Object.hasOwn(numbers, word) ? numbers[word] : null)

const NOT = /^(no|without|remove|removes|removed|delete|dont|don't|not|never|except|skip|drop|hatao|hata|nikalo|nikal|bina|baghair|exclude|minus)$/
const verbs = [
  ['add', /^(add|another|extra|more|include|mazeed|additional)$/],
  ['replace', /^(replace|swap|exchange)$/],
  ['change', /^(make|change|turn|paint|convert|resize|recolou?r|should|badal|badlo|karo|kardo)$/],
  ['move', /^(move|shift|put|place|keep|rakho|rakh|rakhna|bring|take|drag|set)$/],
]
const LIKES = /^(want|need|like|have|add|put|place|give|include|chahiye|also|with|prefer|keep|love)$/

// Does a word after "with" belong to this piece, like the mirror of a
// wardrobe or the shelves of a bookcase, or is it a piece of its own? The
// chairs at a table are pieces, although they say how large the table is.
const isCounted = (type, phrase) => dictionary.get(phrase)?.some((m) => m.count && m.count !== 'seats' && types[type]?.counts?.[m.count]) || false
const isFeature = (type, phrase) =>
  isCounted(type, phrase) ||
  dictionary.get(phrase)?.some((m) => (m.option && Object.hasOwn(types[type]?.options[m.option] || {}, m.value)) || (m.part && types[type]?.parts[m.part]) || (m.type && types[type]?.has?.includes(m.type))) ||
  false

const isLook = (word) => dictionary.get(word)?.some((m) => m.color || m.material || m.scale || m.option || m.style || m.part || m.shade !== undefined)

// ---------- the furniture in a sentence ----------

const readFurniture = (text, own) => {
  const words = (text.match(WORD) || []).map((word) => word.replace(/\.$/, ''))
    .filter(Boolean)
    .map((word) => {
      // "wardrob", "soffa": only when it is not a word of its own
      if (word.length < 4 || dictionary.has(word) || nouns.has(singular(word)) || own.has(word) || wallNamed(word) || /^(window|windows|corner|middle|against|opposite|beside|near|next|front|wall|walls|behind|under|below|facing|both|sides?|these|there|them|then|room|when|what|where|which|need|please|want|from|into|also|more|move|shift|place|keep|remove|delete|without|another|extra|replace|suggest|layout|best|floor|door)$/.test(word)) return word
      const meant = guess(word)
      return meant && (nouns.has(meant) || dictionary.get(meant)?.some((m) => m.color || m.material)) ? meant : word
    })
  const found = []
  let current = null
  let before = [] // words waiting for their noun
  let wish = null // a place said before its noun
  let not = false
  let verb = null
  let feature = false // after "with": the words belong to the current piece
  let goesOn = false // "with a mirror and a stool": the "and" may add to it
  let fresh = true // no noun yet in this part of the sentence
  const loose = []

  const isNoun = (i) => Boolean(nounAt(words, i, own))
  const nounBeforeBreak = (i) => {
    for (; i < words.length && !BREAKS.has(words[i]); i++) if (isNoun(i)) return true
    return false
  }
  // the same, but "the wall opposite the sofa" does not lead to a sofa
  const nounSoon = (i) => {
    for (; i < words.length && !BREAKS.has(words[i]) && !/^(with|wall)$/.test(words[i]) && !placeAt(words, i, own); i++) if (isNoun(i)) return true
    return false
  }

  for (let i = 0; i < words.length; i++) {
    const word = words[i]
    if (BREAKS.has(word)) {
      // "with 3 doors, 2 drawers and a mirror": still about the wardrobe
      if (feature && amountOf(words[i + 1]) !== null && isCounted(current.type, words[i + 2])) {
        current.tail.push('and', words[i + 1], words[i + 2])
        i += 2
        continue
      }
      if (before.length && fresh && current && !(word === 'and' && words[i - before.length - 1] === ',' && nounBeforeBreak(i + 1))) {
        // "a sofa in blue and white": the white belongs to the sofa
        current.tail.push('and', ...before)
        before = []
      }
      if (/[,;]/.test(word)) not = false
      goesOn = feature && /^(and|aur|plus)$/.test(word)
      feature = false
      fresh = true
      continue
    }

    const place = placeAt(words, i, own)
    if (place) {
      if (current && !before.length && !fresh) current.wish ||= place.wish
      else if (current && fresh && !nounBeforeBreak(i + place.length)) current.wish ||= place.wish
      else wish = place.wish
      i += place.length - 1
      feature = false
      continue
    }

    if (NOT.test(word)) {
      // "without pillows" is about the sofa, "without a TV" is not
      let k = i + 1
      while (/^(a|an|any|the|want|need|have|like|put|add)$/.test(words[k] || '')) k++
      const next = nounAt(words, k, own)
      if (current && (goesOn || !fresh) && next && isFeature(current.type, next.phrase) && word !== 'remove') {
        current.tail.push(word)
        goesOn = fresh = false
        feature = true
      } else if (current && !fresh && !next) current.tail.push(word)
      else not = true
      i = k - 1
      continue
    }
    if (/^(nahi|nahin|nai|nhi)$/.test(word)) {
      if (current) current.not = true
      continue
    }
    if (word === 'instead') {
      if (words[i + 1] === 'of') not = true
      continue
    }

    const noun = nounAt(words, i, own)
    // "3 seater sofa" is one sofa, "a 3 seater" is too
    if (noun && !(noun.phrase === 'seater' && nounSoon(i + 1))) {
      if ((feature || goesOn) && current && isFeature(current.type, noun.phrase)) {
        current.tail.push(...(goesOn ? ['with', ...before.filter((w) => !/^(a|an|the)$/.test(w))] : []), ...words.slice(i, i + noun.length))
        i += noun.length - 1
        if (goesOn) before = []
        goesOn = fresh = false
        feature = true
        continue
      }
      goesOn = false
      // "a table with 6 chairs": the 6 belongs to the chairs
      if (feature && current) before = [...current.tail.splice(current.withAt), ...before].filter((w) => w !== 'with')
      // "sofa chair cum bed": the count and the look stand in front
      let amount = null
      const looks = []
      before.forEach((w, k) => {
        const n = amountOf(w)
        if (n !== null && !FEATURE.test(before[k + 1] || noun.phrase) && !(w === 'single' && noun.type === 'bed')) amount = Math.max(amount || 0, n)
        else if (!/^(the|my|some|few|of|x)$/.test(w)) looks.push(w)
      })
      if (/^(some|few|several)$/.test(before.join(' ').match(/\b(some|few|several)\b/)?.[0] || '') && noun.plural) amount = noun.type === 'chair' ? 4 : 2
      current = {
        ...noun,
        amount,
        looks,
        tail: [],
        wish,
        not,
        verb,
        definite: /\b(the|my|this|that)\b/.test(before.join(' ')),
        more: verb === 'add' || /\b(another|more|extra|additional)\b/.test(before.join(' ')),
      }
      found.push(current)
      before = []
      wish = null
      fresh = false
      feature = false
      i += noun.length - 1
      continue
    }

    const does = verbs.find(([, list]) => list.test(word))?.[0]
    if (does && !(does === 'change' && current && !fresh)) {
      verb = does
      not = false
      if (/^(another|more|extra|additional)$/.test(word)) before.push(word)
      else if (does !== 'change') before = []
      continue
    }
    if (LIKES.test(word) && word !== 'with') {
      not = false
      before = [] // "in my room I want": what was said so far is not about a piece
      continue
    }
    if (/^(with|having|including|containing)$/.test(word)) {
      feature = Boolean(current) && !fresh
      if (feature) {
        current.withAt = current.tail.length
        current.tail.push('with')
      } else before = []
      continue
    }

    // after a noun: does a new piece begin here?
    if (current && !fresh && !before.length) {
      const amount = amountOf(word)
      const starts = (amount !== null && !FEATURE.test(words[i + 1] || '') && !feature && nounSoon(i + 1)) || (/^(a|an|the|some)$/.test(word) && !feature && nounSoon(i + 1) && !/^(in|of|to|for)$/.test(words[i - 1]))
      if (!starts) {
        current.tail.push(word)
        continue
      }
      feature = false
    }
    before.push(word)
    if (isLook(word) || /^\d/.test(word)) loose.push(word)
  }
  if (before.length && current && before.some(isLook)) current.tail.push('and', ...before)
  // "the desk under the window and the bookshelf next to it"
  found.forEach((one, i) => {
    if (one.wish?.beside === 'it') one.wish = found[i - 1] ? { ...one.wish, beside: found[i - 1].type } : null
  })
  return { found, loose }
}

// ---------- everything together ----------

// People who fit on a sofa set: "5 seater sofa set" is a sofa for three and
// two armchairs, like the shops here sell it
const sofaSet = (seats) => {
  if (seats <= 3) return [[seats, 1]]
  if (seats === 4) return [[3, 1], [1, 1]]
  if (seats === 5) return [[3, 1], [1, 2]]
  if (seats === 6) return [[3, 1], [2, 1], [1, 1]]
  return [[3, 1], [2, 1], [1, 2]]
}

const differs = (a, b) => ['width', 'depth', 'height'].some((side) => Math.abs(a[side] - b[side]) > 0.01)

// What was said about one piece: its recipe, its size if one was given
const readPiece = ({ type, phrase, looks, tail, item }) => {
  if (item) return { item }
  const real = type === 'sink' ? 'counter' : type
  // "a sofa in blue and white": blue with white cushions
  const colors = tail.filter((word) => dictionary.get(word)?.some((m) => m.color))
  if (type === 'sofa' && colors.length === 2 && tail.at(-1) === colors[1] && tail.at(-2) === 'and') tail = [...tail, 'pillows']
  const text = [...looks, phrase, ...tail].join(' ')
  let read = readWords(text)
  const relatives = [['armchair', 'lounge', 'tub', 'wingback', 'rocking'], ['table', 'desk'], ['chair', 'office'], ['cabinet', 'showcase', 'shelf', 'rack']]
  if (read.recipe && read.recipe.type !== real && !relatives.some((list) => list.includes(read.recipe.type) && list.includes(real))) read = readWords([types[real].label, ...looks].join(' '))
  if (!read.recipe) return {}
  const plain = fitSize(read.recipe.type)
  const size = differs(read.size, plain) ? read.size : null
  return { said: completeRecipe(read.recipe), size, type: type === 'sink' ? 'sink' : read.recipe.type, text }
}

const COMPLETE = /\b(furnish|furnished|furnishing|complete|fully|full furniture|everything|suggest|decorate|decorated|ideas?|you (?:choose|decide|pick)|all furniture|all the furniture|whatever|design (?:my|a|the|this)|setup|set up|finishing touches|fill (?:it|the room))\b/

// text: the message. own: [{ name, … }] My Models, which can be asked for by
// name. catalogue: the ready pieces. Returns what was understood:
//   kind, size [w, d], guessed, openings, none, wallColor, floor, style
//   pieces: [{ type, amount, said, size, item, wish, not, verb, more, definite }]
//   loose: words about a look without a piece ("make it blue")
const readRequest = (text, { own = [], catalogue = [], sides } = {}) => {
  let rest = ' ' + tidy(text)
    .replace(/(\d)\s*[-–]\s*(?=[a-z])/g, '$1 ') // 3-seater
    .replace(/(?<=[a-z])[-–/](?=[a-z])/g, ' ') // l-shaped
    .replace(/([^\d])\.(?=\s|$)|[!?:\n]+/g, '$1 , ')
    .replace(/\bw\//g, 'with ')
    .replace(/[&+](?!\d)/g, ' and ')
    .replace(/\b(\d)\s*\+\s*(\d)(?:\s*\+\s*(\d))?(?:\s*\+\s*(\d))?/g, (_, ...n) => `${n.slice(0, 4).reduce((sum, x) => sum + (+x || 0), 0)} seater`) // 3+2+1 sofa
    .replace(/\bdo not\b|\bdon't\b|\bdont\b|\bno need (of|for)\b/g, ' without ') + ' '
  const names = new Map()
  for (const item of catalogue) if (special.includes(item.id)) names.set(item.name.toLowerCase(), item)
  names.set('chesterfield', catalogue.find((item) => item.id === 'chesterfield') || names.get('chesterfield sofa'))
  for (const item of own) names.set(item.name.toLowerCase(), item)
  if (!names.get('chesterfield')) names.delete('chesterfield')

  const whole = rest
  const sized = readSize(rest)
  const kinded = readKind(sized.rest)
  const opened = readOpenings(kinded.rest, sides || (sized.size ? { width: sized.size[0], depth: sized.size[1] } : undefined))
  const finished = readFinishes(opened.rest)
  rest = finished.rest

  // "a modern sofa" asks for one sofa, "modern style" for the whole room
  const style = readStyle(rest)
  const { found, loose } = readFurniture(rest, names)
  const about = /\b(style|look|theme|feel|vibe|design)\b/.test(whole) || !found.length

  const pieces = []
  for (const one of found) {
    const seats = [...one.looks, ...one.tail].join(' ').match(/\b(\d+|two|three|four|five|six|seven|eight|ten)\s+(?:seaters?|seats?|persons?|people|log)\b/)
    const people = seats ? amountOf(seats[1]) : null
    const wants = { wish: one.wish, not: one.not, verb: one.verb, more: one.more, definite: one.definite, plural: one.plural }
    if (one.set === 'sofa' || (one.type === 'sofa' && !one.item && people > 4 && !/\b(l|corner|sectional)\b/.test([one.phrase, ...one.looks].join(' ')))) {
      const without = (list) => list.filter((word, i, all) => !/^(seaters?|seats?)$/.test(word) && !(amountOf(word) !== null && /^seat/.test(all[i + 1] || '')))
      for (const [size, amount] of sofaSet(people || 5)) {
        const piece = readPiece({ ...one, type: size === 1 ? 'armchair' : 'sofa', phrase: size === 1 ? 'armchair' : `${size} seater sofa`, looks: without(one.looks), tail: without(one.tail) })
        pieces.push({ ...wants, amount, ...piece, wish: size === 3 ? one.wish : null, set: true })
      }
    } else if (one.type === 'sofa' && one.phrase === 'seater' && people === 1) pieces.push({ ...wants, amount: one.amount || 1, ...readPiece({ ...one, type: 'armchair', phrase: 'armchair', looks: [] }) })
    else {
      const piece = one.phrase === 'seater' ? readPiece({ ...one, phrase: 'seater sofa' }) : readPiece(one)
      pieces.push({ type: one.type, ...wants, amount: one.amount ?? (one.plural && one.type !== 'curtain' && !one.definite ? null : 1), people, ...piece })
      if (one.set === 'bed') for (const [type, amount] of [['bedside', 2], ['wardrobe', 1], ['dressing', 1]]) pieces.push({ ...wants, wish: null, type, amount })
      if (one.set === 'dining') pieces.push({ ...wants, wish: null, type: 'chair', amount: people || null, forTable: true })
    }
  }

  return {
    kind: kinded.kind,
    size: sized.size,
    guessed: Boolean(sized.guessed),
    openings: opened.openings,
    none: opened.none,
    wallColor: finished.wallColor,
    floor: finished.floor,
    style: style && (about || found.length === 0) ? style : null,
    maybeStyle: style,
    pieces,
    loose: loose.join(' '),
    complete: COMPLETE.test(whole),
    // seats asked for without naming a sofa: "seating for 6 people"
    seating: found.some((one) => ['sofa', 'armchair', 'table'].includes(one.type)) ? null : +(whole.match(/\b(\d+) (?:people|persons|guests|log)\b/)?.[1] || 0) || null,
  }
}

export default readRequest
