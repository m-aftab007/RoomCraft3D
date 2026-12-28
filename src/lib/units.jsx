// Units of length, in one place.
//
// Inside the app every size is in metres: the room store, saved projects,
// share links, the furniture catalogue and Three.js all work in metres, and
// the 3D models are made in metres too. People in Pakistan measure rooms in
// feet, so everything the user SEES is in feet and inches, and the grid and
// snapping follow feet. Only this file knows how to turn one into the other.
//
// Because saved designs stay in metres, projects saved before the switch to
// feet open exactly as they were. A feet / metres switch could be added later
// by changing the format functions below.

export const FOOT = 0.3048 // metres in one foot (exact)
export const INCH = FOOT / 12

// sizes written in feet or inches, turned into metres for the code
export const feet = (n) => n * FOOT
export const inches = (n) => n * INCH

// 3.81 metres -> 12' 6"   (rounded to the nearest inch; a rug is half an inch)
export const formatLength = (metres) => {
  const total = Math.round(metres / INCH)
  if (!total && metres >= INCH / 4) return '½"'
  const ft = Math.floor(total / 12)
  const inch = total % 12
  return ft === 0 ? `${inch}"` : `${ft}' ${inch}"`
}

// for numbers that change all the time (the mouse position): 12.5
// `|| 0` turns -0 into 0, so a point just left of zero does not show "-0.0"
export const toFeet = (metres, decimals = 1) => (+(metres / FOOT).toFixed(decimals) || 0).toFixed(decimals)

// Reads a length the user typed, in feet and inches, and returns metres, or
// null when it cannot be read. Accepted: 13' 2"   13'2   13 2   13.5   13ft 2in
// 13'   158"   158in   ½". A plain number is feet.
export const parseLength = (text) => {
  const t = String(text)
    .trim()
    .toLowerCase()
    .replace(/feet|foot|ft|[\u2032\u2019]/g, "'")
    .replace(/inches|inch|in|[\u2033\u201d]/g, '"')
    .replace(/^½/, '0.5')
  const num = '(\\d+(?:\\.\\d+)?)'
  let m = t.match(new RegExp(`^${num}\\s*'\\s*(?:${num}\\s*"?)?$`))
  if (m) return feet(+m[1]) + inches(+(m[2] || 0))
  m = t.match(new RegExp(`^${num}\\s*"$`))
  if (m) return inches(+m[1])
  m = t.match(new RegExp(`^${num}(?:\\s+${num})?$`))
  if (m) return feet(+m[1]) + inches(+(m[2] || 0))
  return null
}

// 11.15 square metres -> 120 sq ft
export const formatArea = (squareMetres) => `${Math.round(squareMetres / (FOOT * FOOT))} sq ft`
