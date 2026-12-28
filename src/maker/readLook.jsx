// What a sentence says about a model that has no recipe: one an artist made,
// or a file somebody imported. Only its colour and its size can be changed,
// so this listens for nothing else: "dark blue", "longer", "7 feet wide".

import { mixColor, readMeanings, readSizes, tidy } from './readWords.jsx'
import { nameOfColor } from './words.jsx'

// size is the model's size now. Returns { color, size, understood, unknown };
// color is null when none was said.
const readLook = (text, size) => {
  const { sizes, rest } = readSizes(tidy(text))
  const { out, unknown } = readMeanings(rest)
  const next = { ...size }
  const understood = []
  let color = null
  let shade = null
  for (const { phrase, meanings } of out) {
    const find = (kind) => meanings.find((meaning) => meaning[kind] !== undefined)
    if (find('shade')) shade = find('shade').shade
    if (find('color')) {
      color = find('color').color
      if (shade === 'dark') color = mixColor(color, '#0d0d10', 0.42)
      if (shade === 'light') color = mixColor(color, '#ffffff', 0.42)
      shade = null
    }
    if (find('scale')) {
      for (const [side, times] of Object.entries(find('scale').scale)) next[side] = size[side] * times
      understood.push(phrase)
    }
  }
  if (color) understood.push(nameOfColor(color))
  for (const { value, side: said, step } of sizes) {
    // the length is the longer side
    const side = said === 'length' ? (size.depth > size.width ? 'depth' : 'width') : said || 'width'
    if (step) next[side] = size[side] + step * value
    else if (side === 'round') [next.width, next.depth] = [value, value]
    else next[side] = value
  }
  if (sizes.length) understood.push('new size')
  return { color, size: next, understood, unknown: [...new Set(unknown)] }
}

export default readLook
