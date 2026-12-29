// Reads a sentence and turns it into a recipe.
//
//   "neela velvet sofa 7 feet with golden legs"
//   -> { type: 'sofa', parts: { body: velvet, blue; legs: brass }, 2.13 m wide }
//
// It is a small program with a dictionary, not an AI. That makes it free,
// instant and working without internet, and the same words always give the
// same model. The Model Maker page shows what was understood, and
// `unknown` lists the words that were not.
//
// Given the recipe of an existing model it changes that one instead:
// "make it longer", "legs in black", "remove the pillows".

import dictionary, { phraseSizes } from './words.jsx'
import types from './types.jsx'
import { clamp, completeRecipe, fitSize, optionSize } from './recipe.jsx'

const FOOT = 0.3048
const INCH = 0.0254

// small letters, straight quotes, and not a whole novel
export const tidy = (text) => String(text).toLowerCase().replace(/[“”]/g, '"').replace(/[‘’]/g, "'").slice(0, 400)

// ---------- sizes ----------

const units = [
  [/^(feet|foot|ft|fit|fut|futt|')$/, FOOT],
  [/^(inches|inch|in|''|"|inchs)$/, INCH],
  [/^(meters|meter|metres|metre|m|mtr)$/, 1],
  [/^(centimeters|centimetres|centimeter|cms|cm)$/, 0.01],
  [/^(mm|millimeters)$/, 0.001],
]
const metresOf = (value, unit) => value * (units.find(([words]) => words.test(unit))?.[1] || FOOT)

const UNIT = "(feet|foot|ft|fit|futt|fut|inches|inchs|inch|centimeters|centimetres|cms|cm|mm|meters|metres|meter|metre|mtr|m|''|\"|')"
const NUMBER = '(\\d+(?:\\.\\d+)?)'
const SIDES = [
  ['length', /^(long|length|lamba|lambi|lambai)$/],
  ['width', /^(wide|width|chaura|chauri|chaurai|chora|across)$/],
  ['depth', /^(deep|depth|gehra|gehri|gehrai)$/],
  ['height', /^(tall|high|height|uncha|unchi|ooncha|oonchi|unchai|oonchai)$/],
  ['round', /^(diameter|dia|round|gol|gola)$/],
]
const sideOf = (word) => SIDES.find(([, words]) => words.test(word))?.[0]
// the words of a text, without the commas and full stops behind them
const wordsOf = (text) => text.trim().split(/\s+/).map((word) => word.replace(/[,.;:!?]+$/, ''))

// Words that make a size a step: 2 feet longer is not 2 feet long
const STEPS = {
  longer: ['length', 1], bigger: ['length', 1], larger: ['length', 1], wider: ['width', 1], broader: ['width', 1], taller: ['height', 1], higher: ['height', 1], deeper: ['depth', 1],
  shorter: ['length', -1], smaller: ['length', -1], narrower: ['width', -1], slimmer: ['width', -1], lower: ['height', -1], shallower: ['depth', -1], thinner: ['depth', -1],
}
const PLUS = /^(more|extra|zyada|ziada|barhao|barha|badhao|increase|add|extend|raise)$/
const LESS = /^(less|kam|kum|ghatao|reduce|decrease|cut|lower)$/

// Looks for such a word right after a size ("2 feet longer", "1 foot more
// width", "2 foot aur lamba") or before it ("longer by 2 feet", "reduce the
// height by 6 inches", "add a foot to the width"). used is how many of the
// words after the size belong to it.
const stepAt = (before, after) => {
  const next = wordsOf(after)
  if (STEPS[next[0]]) return { side: STEPS[next[0]][0], step: STEPS[next[0]][1], used: 1 }
  const way = PLUS.test(next[0]) ? 1 : LESS.test(next[0]) ? -1 : 0
  if (way) return { side: sideOf(next[1]) || 'length', step: way, used: sideOf(next[1]) ? 2 : 1 }
  // "aur" is "more" here, but "and" everywhere else
  if (next[0] === 'aur' && sideOf(next[1])) return { side: sideOf(next[1]), step: 1, used: 2 }

  const last = wordsOf(before).slice(-6)
  if (last.at(-1) === 'by') {
    const word = last.findLast((one) => STEPS[one] || PLUS.test(one) || LESS.test(one))
    if (STEPS[word]) return { side: STEPS[word][0], step: STEPS[word][1], used: 0 }
    if (word) return { side: last.map(sideOf).findLast(Boolean) || 'length', step: PLUS.test(word) ? 1 : -1, used: 0 }
  }
  if (last.at(-1) === 'add') {
    const to = next[0] === 'to' ? next.slice(1, 4).findIndex(sideOf) : -1
    return { side: to < 0 ? 'length' : sideOf(next[to + 1]), step: 1, used: to < 0 ? 0 : to + 2 }
  }
  return null
}

const NUMBERS = { a: 1, an: 1, one: 1, ek: 1, two: 2, do: 2, three: 3, teen: 3, four: 4, char: 4, five: 5, panch: 5, six: 6, chay: 6, seven: 7, saat: 7, eight: 8, aath: 8, nine: 9, nau: 9, ten: 10, das: 10 }

// Takes the sizes out of the text. Returns them and the text without them.
// "7 ft 6 in wide", "6x4 feet", "200 cm long", "5 by 3 by 2.5 ft"
//   { value }            in metres
//   { side }             which side it is, if that was said. length is the
//                        width of a sofa, but a bed is long from head to foot
//   { step }             1 or -1 when it is added to the size there is
export const readSizes = (said) => {
  let text = said.replace(/\b(?:half an?|([a-z]+))\s+(?=(?:feet|foot|ft|fit|futt|fut|inches|inch)\b)/g, (all, word) => (word ? (NUMBERS[word] ? NUMBERS[word] + ' ' : all) : '0.5 '))
  const found = []
  const keep = (value, before, after) => {
    const { used = 0, ...step } = stepAt(before, after) || {}
    if (step.step) {
      found.push({ value, ...step })
      return ' ' + after.trim().split(/\s+/).slice(used).join(' ')
    }
    const [next] = wordsOf(after)
    const side = sideOf(next)
    found.push({ value, side })
    return side && side !== 'round' ? ' ' + after.trim().slice(next.length) : ' ' + after
  }

  // three or two numbers with x or "by" between them, the unit at the end
  // or after each number
  const by = '\\s*(?:x|×|\\*|by|ba|into)\\s*'
  const unit = `\\s*${UNIT}?`
  const several = new RegExp(`${NUMBER}${unit}${by}${NUMBER}${unit}(?:${by}${NUMBER}${unit})?(?![a-z])`)
  const match = text.match(several)
  if (match && (match[2] || match[4] || match[6] || !match[5])) {
    const [all, a, ua, b, ub, c, uc] = match
    const last = uc || ub || ua || 'ft'
    found.push({ value: metresOf(+a, ua || last), side: 'width' }, { value: metresOf(+b, ub || last), side: 'depth' })
    if (c) found.push({ value: metresOf(+c, uc || last), side: 'height' })
    text = text.replace(all, ' ')
  }

  // single sizes, feet and inches together or one unit
  const single = new RegExp(`${NUMBER}\\s*(?:feet|foot|ft|fit|futt|fut|')\\s*(?:and\\s*)?${NUMBER}\\s*(?:inches|inchs|inch|in|''|")?(?![a-z\\d])|${NUMBER}\\s*${UNIT}(?![a-z])`)
  for (let guard = 0; guard < 6; guard++) {
    const one = text.match(single)
    if (!one) break
    const value = one[1] ? +one[1] * FOOT + +one[2] * INCH : metresOf(+one[3], one[4])
    text = text.slice(0, one.index) + keep(value, text.slice(0, one.index), text.slice(one.index + one[0].length))
  }
  return { sizes: found, rest: text }
}

// ---------- spelling ----------

// How many letters have to be added, removed, changed or swapped to get from
// one word to the other
const difference = (a, b) => {
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)]
  for (let i = 1; i <= a.length; i++) {
    rows.push([i])
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1]
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (same ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1)
    }
  }
  return rows[a.length][b.length]
}

const oneWords = [...dictionary.keys()].filter((phrase) => !phrase.includes(' ') && phrase.length > 3)
// Words that are right as they are: "dark" is part of "dark blue" and no
// mistake for "dari", a rug, and a plan is not a plant
const shades = { dark: 'dark', deep: 'dark', gehra: 'dark', gehri: 'dark', gehray: 'dark', light: 'light', pale: 'light', halka: 'light', halki: 'light', soft: 'light' }
const everyday = 'basic certain close closer closed country over plan plans planned self store true'.split(' ')
const correct = new Set([...everyday, ...Object.keys(shades), ...[...dictionary.keys()].flatMap((phrase) => phrase.split(' '))])

// The dictionary word that was most likely meant: one mistake is forgiven in
// a short word, two in a long one. The first letter has to be right.
export const guess = (word) => {
  if (word.length < 4 || /\d/.test(word) || correct.has(word)) return null
  const allowed = word.length < 7 ? 1 : 2
  let best = null
  let least = allowed + 1
  for (const known of oneWords) {
    if (known[0] !== word[0] || Math.abs(known.length - word.length) > allowed) continue
    const off = difference(word, known)
    if (off < least) [best, least] = [known, off]
  }
  return best
}

// ---------- from words to meanings ----------

// The phrase as it is in the dictionary: "side tables" are found under "side
// table"
const phraseIn = (words) => {
  const phrase = words.join(' ')
  return [phrase, phrase.replace(/s$/, '')].find((one) => dictionary.has(one))
}

export const readMeanings = (text) => {
  const words = text.replace(/[^\p{L}\p{M}\d.\s]/gu, ' ').split(/\s+/).filter(Boolean)
  const out = []
  const unknown = []
  for (let i = 0; i < words.length; ) {
    // "dark" and "light" in front of a colour change that colour. Checked
    // first, because "light" on its own is a lamp.
    const tone = shades[words[i]]
    const isColor = (count) => dictionary.get(words.slice(i + 1, i + 1 + count).join(' '))?.some((m) => m.color)
    const known = dictionary.get(words.slice(i, i + 2).join(' ')) || dictionary.get(words.slice(i, i + 3).join(' '))
    if (tone && !known && (isColor(1) || isColor(2))) {
      out.push({ phrase: words[i], meanings: [{ shade: tone }] })
      i++
      continue
    }
    // the longest phrase first: "coffee table" before "table"
    let length = Math.min(4, words.length - i)
    while (length > 0 && !phraseIn(words.slice(i, i + length))) length--
    if (length > 0) {
      const phrase = phraseIn(words.slice(i, i + length))
      out.push({ phrase, meanings: dictionary.get(phrase) })
      i += length
      continue
    }
    // "3seater", or a number on its own
    const number = words[i].match(/^(\d+)([\p{L}]*)$/u)
    if (number) {
      out.push({ phrase: number[1], meanings: [{ number: +number[1] }] })
      if (number[2]) words[i] = number[2]
      else i++
      continue
    }
    const meant = guess(words[i])
    if (meant) {
      words[i] = meant // read again with the right spelling
      continue
    }
    unknown.push(words[i])
    i++
  }
  return { out, unknown }
}

export const mixColor = (color, target, share) => {
  const part = (hex, k) => parseInt(hex.slice(1 + k * 2, 3 + k * 2), 16)
  return '#' + [0, 1, 2].map((k) => Math.round(part(color, k) + (part(target, k) - part(color, k)) * share).toString(16).padStart(2, '0')).join('')
}

// The wood tone that comes closest to a colour word: "brown wood"
const woodTones = { '#7a4f33': '#8a5f41', '#4b2f22': '#4a362b', '#1f2022': '#33281f', '#a8282b': '#7c3f2b', '#b5834f': '#b17a48', '#e9dcc0': '#e0c8a2', '#d3bf9f': '#dcc096', '#c39a45': '#c79a5c' }

const METALS = ['metal', 'iron', 'chrome', 'steel']

// Gives a part its new colour and material. `look` is what was said about it.
const dress = (type, parts, name, look) => {
  const rule = types[type].parts[name]
  if (!rule || rule.hidden) return false
  const part = { ...parts[name] }
  let { material, color } = look
  const allowed = (kind) => rule.kinds?.includes(kind)

  if (look.metal && METALS.some(allowed) && !['linen', 'velvet', 'cotton', 'leather', 'boucle'].some(allowed)) {
    // golden legs are brass, a golden sofa is only yellow
    material = material && METALS.includes(material) ? material : 'metal'
    color = look.metal
  } else if (color && material === 'wood' && !look.isWood) {
    // "white wooden" is painted wood, "brown wooden" is a brown kind of wood
    if (woodTones[color]) color = woodTones[color]
    else material = 'paint'
  } else if (color && !material && part.material === 'wood') {
    if (woodTones[color]) color = woodTones[color]
    else if (allowed('paint')) material = 'paint'
  } else if (color && !material && METALS.includes(part.material)) {
    material = color === '#1f2022' ? 'iron' : allowed('paint') ? 'paint' : part.material
  }
  if (material && !allowed(material)) {
    if (!color) return false
    material = undefined
  }
  if (material) {
    // leather nobody gave a colour is brown, not the grey of the linen that
    // was there
    if (material === 'leather' && !color && part.material !== 'leather' && part.color === rule.color) color = '#8a5030'
    part.material = material
    // bare metals, glass and stone have a natural colour of their own
    if (!color) color = { iron: '#2a2b2e', steel: '#d5d8da', chrome: '#e6e8ea', metal: '#d6a85a', glass: '#c3d9d0', marble: '#f3f1ec', stone: '#b9b2a6', wood: '#a8794f', cane: '#d9b36c', wicker: '#c9a36b' }[material]
    if (material === 'marble' && color === '#1f2022') color = '#34363a'
  }
  if (color) part.color = color
  // doors that look like their frame change together with it
  for (const [other, { follows }] of Object.entries(types[type].parts)) {
    if (follows === name && JSON.stringify(parts[other]) === JSON.stringify(parts[name])) parts[other] = part
  }
  parts[name] = part
  return true
}

// People name parts loosely: the "frame" of a glass table is its base, the
// "legs" of a chair are its frame. The first of these that exists is meant.
const partNames = {
  legs: ['legs', 'base', 'frame'], base: ['base', 'legs', 'frame', 'case'], frame: ['frame', 'base', 'body', 'legs'], body: ['body', 'frame', 'case', 'seat'],
  seat: ['seat', 'body'], back: ['seat', 'body'], cover: ['cover', 'body', 'seat'], top: ['top', 'body'], fronts: ['fronts', 'body'], pillows: ['pillows', 'seat'],
  head: ['head', 'frame'], handles: ['handles', 'rod'], sheet: ['sheet', 'cover'],
}
const findPart = (type, name) => (partNames[name] || [name]).find((part) => types[type].parts[part])

// Which part an adjective without a noun belongs to: "leather bed", "oak
// wardrobe", "glass table". The first part that can be made of it.
const partFor = (type, look) => {
  const names = Object.keys(types[type].parts).filter((name) => !types[type].parts[name].hidden)
  // a black lamp has a black stand and still gives a warm light
  if (types[type].parts.shade) return 'base'
  if (look.material) {
    const fits = names.find((name) => types[type].parts[name].kinds?.includes(look.material))
    if (fits) return fits
  }
  return names[0]
}

// The parts that belong to the whole piece as well (joins in types.jsx),
// unless somebody chose another look for them: black legs stay black when
// the table becomes white.
const SOLID = ['wood', 'paint', 'gloss', ...METALS]
const partsJoining = (type, parts, target) => {
  const sameLook = (a, b) => a.material === b.material && a.color === b.color
  return Object.entries(types[type].parts)
    .filter(([name, { joins }]) => joins === target && [types[type].parts[name], parts[target]].some((look) => sameLook(look, parts[name])))
    .map(([name]) => name)
}

// ---------- the reader ----------

// People a table is made for -> [width, depth]
const tableFor = { 1: [0.7, 0.6], 2: [0.8, 0.8], 4: [1.2, 0.8], 5: [1.4, 0.85], 6: [1.6, 0.9], 8: [2.05, 1.0], 10: [2.6, 1.05], 12: [3.1, 1.1] }
const roundFor = { 1: 0.6, 2: 0.75, 4: 1.05, 5: 1.2, 6: 1.35, 8: 1.55, 10: 1.6, 12: 1.6 }
const nearest = (table, n) => table[Object.keys(table).map(Number).sort((a, b) => Math.abs(a - n) - Math.abs(b - n))[0]]

// Pakistani and international mattress sizes, the frame around it included
const bedSizes = [
  [/\b(single|twin)\b/, [1.05, 2.08]],
  [/\b(king|kingsize)\b/, [1.93, 2.12]],
  [/\b(queen|queensize)\b/, [1.63, 2.1]],
  [/\b(double)\b/, [1.45, 2.05]],
]

// Returns { recipe, size, understood, unknown, others } or { recipe: null }
// when no kind of furniture was named. others are pieces named besides it.
// previous is { recipe, size } of the model to change.
const readWords = (text, previous) => {
  const clean = tidy(text)
  const { sizes, rest } = readSizes(clean)
  const { out, unknown } = readMeanings(rest)
  const all = out.flatMap(({ meanings }) => meanings)

  // 1. the kind of furniture. The last one named counts ("chair with a table
  // lamp" is rare, "sofa chair" is not); an existing model keeps its kind
  // unless the sentence clearly asks for something new.
  const named = out.filter(({ meanings }) => meanings.some((m) => m.type))
  const pick = named.find(({ meanings }) => !meanings.some((m) => m.part || m.option || m.material || m.count)) || named[0]
  let type = pick?.meanings.find((m) => m.type).type
  const material = (name) => all.some((m) => m.material === name)
  // some materials turn one kind of furniture into another
  if (type === 'armchair' && (material('cane') || material('wicker') || (material('wood') && !/\bwith (wooden|wood) (legs|feet)/.test(clean) && !all.some((m) => m.part === 'legs')))) type = 'lounge'
  if (type === 'table' && /\b(study|computer|office|laptop)\b/.test(clean)) type = 'desk'
  if (!type && previous) type = previous.recipe.type
  if (!type) return { recipe: null, size: null, understood: [], unknown, others: [] }
  const changing = previous && previous.recipe.type === type
  const rule = types[type]

  const start = completeRecipe(changing ? previous.recipe : { type })
  const [options, parts] = [{ ...start.options }, { ...start.parts }]
  const base = changing ? { ...previous.size } : fitSize(type)
  const size = { ...base }
  const understood = changing ? [] : [rule.label]
  let number = null // the last one said, until the word it counts comes
  const say = (what) => understood.includes(what) || understood.push(what)
  const setOption = (option, value) => {
    if (!Object.hasOwn(rule.options[option] || {}, value)) return false
    // "without a mirror"
    if (value === 'yes' && number === 0 && rule.options[option].no) value = 'no'
    options[option] = value
    const left = (value === 'none' || value === 'no') && option !== 'standing'
    say(left ? 'no ' + (option === 'head' ? 'headboard' : option) : rule.options[option][value].toLowerCase())
    return true
  }

  // 2. styles first, so that anything said more exactly can overrule them
  for (const { style } of all) {
    if (!style) continue
    for (const [option, value] of Object.entries(style.options)) if (rule.options[option]) setOption(option, value)
    if (style.legs) for (const name of ['legs', 'base']) if (rule.parts[name]) dress(type, parts, name, { ...style.legs, isWood: true })
    if (style.wood) for (const name of ['frame', 'legs', 'top', 'base', 'body', 'fronts']) if (rule.parts[name]?.kinds?.includes('wood')) dress(type, parts, name, { material: 'wood', color: style.wood, isWood: true })
    if (style.cloth) dress(type, parts, partFor(type, { material: style.cloth }), { material: style.cloth })
  }

  // 3. go through the sentence. Colours and materials wait in `look` until
  // the part they belong to is named: "golden legs".
  let look = {}
  let lastPart = null
  let lastNamed = null // the same, but not forgotten at "and"
  let joined = false // true after a "with" or "and"
  const others = [] // other pieces that were named
  let shade = null
  const flush = (part, named = part) => {
    if (!look.color && !look.material) return
    // a wicker chair has a woven seat and back in a wooden frame
    if (look.material === 'wicker' && !Object.values(rule.parts).some(({ kinds, hidden }) => !hidden && kinds?.includes('wicker') && kinds[0] !== 'cane')) look.material = 'cane'
    // cane is not a cloth but another way to make a seat, a back or a door
    if (look.material === 'cane') {
      const places = named === 'seat' ? ['seat'] : named === 'back' ? ['back'] : ['seat', 'back', 'front', 'head']
      for (const option of places) if (rule.options[option]?.cane) options[option] = 'cane'
      if (look.color && parts.cane) parts.cane = { ...parts.cane, color: look.color }
      say('cane')
      look = {}
      return
    }
    if (look.material === 'glass' && rule.options.front?.glass) options.front = 'glass'
    const target = part || partFor(type, look)
    const joined = part || (look.material && !SOLID.includes(look.material)) ? [] : partsJoining(type, parts, target)
    if (dress(type, parts, target, look)) {
      for (const name of joined) dress(type, parts, name, look)
      // "a cane chair with a green seat": a coloured seat is a cushion
      if (part === 'seat' && rule.options.seat?.padded && !['wood', 'paint'].includes(look.material)) options.seat = 'padded'
      if (look.words) say(look.words.join(' ') + (part && rule.parts[target]?.label ? ' ' + rule.parts[target].label.toLowerCase() : ''))
      // wood asked for on a padded bed means a wooden headboard
      if (type === 'bed' && target === 'frame' && ['panel', 'channels', 'tufted'].includes(options.head)) options.head = 'wood'
      if (type === 'chair' && ['wood', 'paint'].includes(look.material) && !part) [options.back, options.seat] = [options.back === 'padded' ? 'slats' : options.back, 'wood']
      if (type === 'stool' && look.material === 'wood' && !part) options.seat = 'wood'
      // four metal legs with boards between them look odd, a steel frame does not
      if ((target === 'base' || joined.includes('base')) && rule.options.base?.frame && METALS.includes(parts.base.material) && options.base === 'legs' && options.legs === Object.keys(rule.options.legs)[0]) options.base = 'frame'
      if (rule.options.legs?.metal && METALS.includes(parts.legs?.material || parts.frame?.material) && target !== 'body' && /legs|frame/.test(target) && ['tapered', 'plinth'].includes(options.legs)) options.legs = 'metal'
    }
    look = {}
  }

  for (const { phrase, meanings } of out) {
    const has = (kind) => meanings.find((m) => m[kind] !== undefined)
    if (has('shade')) {
      shade = has('shade').shade
      continue
    }

    // "with doors": as many as usually look right
    const some = has('count')?.count
    if (some && number === null && rule.counts?.[some] && !options[some]) {
      const [low, , high] = rule.counts[some]
      options[some] = clamp(2, low, high)
      say('with ' + phrase)
    }

    // "3 doors", "without pillows", "six seater"
    if (some && number !== null) {
      const { count } = has('count')
      const real = count === 'seats' ? null : count
      if (count === 'seats' && number > 0) {
        say(number + ' seats')
        if (type === 'sofa' || type === 'armchair') size.width = number * 0.63 + 0.34 + (options.chaise !== 'none' ? 0.2 : 0)
        else if (type === 'table') [size.width, size.depth] = options.shape === 'round' || /\b(round|gol|circular)\b/.test(clean) ? [nearest(roundFor, number), nearest(roundFor, number)] : nearest(tableFor, number)
        else if (type === 'bench') size.width = number * 0.55
      } else if (real && rule.counts?.[real]) {
        const [low, , high] = rule.counts[real]
        options[real] = clamp(number, low, high)
        say(number ? `${options[real]} ${phrase}` : `no ${phrase}`)
        // a wardrobe door is about half a metre wide
        if (real === 'doors' && type === 'wardrobe' && !sizes.length) size.width = options.doors * 0.52
      } else if (number === 0 && has('part')) {
        if (has('part').part === 'legs') setOption('legs', 'none') || setOption('legs', 'plinth')
        if (has('part').part === 'pillows') options.pillows = 0
        if (has('part').part === 'throw') setOption('throw', 'no')
        if (has('part').part === 'handles') setOption('handles', 'none')
        if (has('part').part === 'fringe') setOption('fringe', 'no')
      }
      number = null
      continue
    }
    if (number === 0 && has('part')) {
      const none = { legs: ['legs', 'none'], handles: ['handles', 'none'], throw: ['throw', 'no'], fringe: ['fringe', 'no'], head: ['head', 'none'] }[has('part').part]
      if (none) setOption(...none)
      number = null
      continue
    }
    if (has('number')) {
      number = has('number').number
      if (number !== 0) flush(lastPart)
      continue
    }

    // a choice of the design that this kind of furniture has. Tables have
    // round tops, sofas round arms: "round" finds its own place.
    const choice = meanings.find((m) => m.option && Object.hasOwn(rule.options[m.option] || {}, m.value))
    const isLook = has('color') || has('material')
    if (choice && !(isLook && !['front', 'pattern', 'head'].includes(choice.option) && !phrase.includes(' '))) {
      setOption(choice.option, choice.value)
      // a chesterfield has a buttoned back and rolled arms
      for (const { option, value } of meanings) if (option && option !== choice.option) setOption(option, value)
      if (has('type')) flush(null)
      // "gold pedestal", "brass knobs": the choice is also the part meant
      // (but in "white framed wardrobe" the white is for the whole wardrobe)
      const real = { base: 'base', legs: 'legs', handles: 'handles', front: 'fronts', head: 'head' }[choice.option]
      const waiting = look.color || look.material
      if (real && findPart(type, real) && !has('type') && !(waiting && real === 'fronts')) {
        if (waiting) flush(findPart(type, real), real)
        lastPart = findPart(type, real)
      }
      number = null
      continue
    }

    if (isLook) {
      const color = has('color')
      const kind = has('material')
      // a colour after a complete look starts the next one: "blue velvet, red"
      if (color && look.color && !kind) flush(lastPart)
      if (color) {
        let tone = color.color
        if (shade === 'dark') tone = mixColor(tone, '#0d0d10', 0.42)
        if (shade === 'light') tone = mixColor(tone, '#ffffff', 0.42)
        look.color = tone
        if (color.metal) look.metal = color.metal
      }
      if (kind) {
        look.material = kind.material
        if (kind.color) {
          look.color = kind.color
          look.isWood = true
        }
      }
      look.words = [...(look.words || []), (shade ? shade + ' ' : '') + phrase]
      shade = null
      continue
    }

    if (has('part')) {
      const { part } = has('part')
      const real = findPart(type, part)
      if (real) {
        if (look.color || look.material) flush(real, part)
        // "cane seat and back": the second part is made like the first
        else if (part === 'back' && options.seat === 'cane' && lastNamed === 'seat' && rule.options.back?.cane) options.back = 'cane'
        lastPart = real
        lastNamed = part
        if (part === 'pillows' && rule.counts?.pillows && !options.pillows) options.pillows = Math.max(1, Math.min(2, rule.counts.pillows[2]))
      }
      number = null
      continue
    }

    if (has('type')) {
      // "with a footstool" is a second piece, and this builds one at a time
      const other = has('type').type
      if (joined && other !== type && !rule.has?.includes(other) && !shades[phrase]) others.push(phrase)
      flush(null)
      lastPart = null
      number = null
      continue
    }
    if (has('scale')) {
      const { scale } = has('scale')
      if (!sizes.length) for (const [side, k] of Object.entries(scale)) size[side] = base[side] * k
      say(phrase)
      continue
    }
    if (/^(with|and|aur|but|or)$/.test(phrase)) {
      joined = true
      flush(lastPart)
      lastPart = null
    }
  }
  flush(lastPart)

  // 4. sizes. Some choices bring their own (a corner desk is deeper); they
  // only count when they are new, and never against a size that was said.
  const before = optionSize(type, start.options)
  for (const [side, value] of Object.entries(optionSize(type, options))) {
    if (side === 'lift' || before[side] === value) continue
    // "a small round table" is a small one of the round ones
    const times = size[side] / base[side]
    if (!sizes.length && !all.some((m) => m.count)) size[side] = value * times
    else if (Math.abs(times - 1) < 0.001) size[side] = value
  }
  if (type === 'bed') {
    const known = bedSizes.find(([word]) => word.test(clean))
    if (known) {
      ;[size.width, size.depth] = known[1]
      say(clean.match(known[0])[0] + ' size')
    }
  }
  for (const { phrase } of out) if (phraseSizes[phrase] && !changing) Object.assign(size, phraseSizes[phrase])
  const isRound = options.shape === 'round' || ['tub', 'office', 'pendant', 'tablelamp', 'plant', 'vase', 'basket', 'fan', 'ceilinglight'].includes(type)
  const isTall = ['floorlamp', 'plant', 'tablelamp', 'vase', 'pendant'].includes(type)
  let free = 0
  for (const { value, side: said, step } of sizes) {
    const side = said === 'length' ? (rule.long === 'depth' ? 'depth' : 'width') : said
    if (step) {
      size[side] = base[side] + step * value
      if (isRound && side === 'width') size.depth = size.width
    }
    else if (!side && isTall) size.height = value
    // a 55 inch television is 55 inches from corner to corner
    else if (!side && type === 'tv') [size.width, size.height] = [value * 0.872, value * 0.49 + (options.standing === 'no' ? 0 : 0.06)]
    else if (side === 'round' || (isRound && side !== 'height' && side !== 'depth')) [size.width, size.depth] = [value, value]
    else if (side) size[side] = value
    // a bare size is the longest side: the width of a sofa, the length of a
    // bed, and above the height of a lamp
    else if (rule.long === 'depth' && value > 1.62) size.depth = value
    else size[['width', 'depth', 'height'][Math.min(2, free++)]] = value
  }
  const real = fitSize(type, size)
  if (sizes.length) {
    const names = { width: 'wide', depth: rule.long === 'depth' ? 'long' : 'deep', height: 'high' }
    for (const side of Object.keys(names)) if (Math.abs(real[side] - base[side]) > 0.02) say(`${Math.round((real[side] / FOOT) * 10) / 10} ft ${names[side]}`)
  }
  const changed = completeRecipe({ type, options, parts })
  return { recipe: changed, size: real, understood, unknown: [...new Set(unknown)], others: [...new Set(others)] }
}

export default readWords
