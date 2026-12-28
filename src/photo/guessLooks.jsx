// Decides what each colour of the photo is made of, and which colour the
// part gets.
//
// A photo only shows colours, so this is a guess from three things: what the
// user said ("walnut chair with cream velvet"), what kind of furniture it is
// (the largest part of a sofa is cloth) and where the colour sits (what
// carries the piece is a frame or legs). The user can change every guess.

import { apartFrom, toHex } from './lab.jsx'

export const SOFT = ['sofa', 'armchair', 'tub', 'wingback', 'lounge', 'pouf', 'bed', 'chair', 'office', 'stool', 'bench', 'headboard']
const CLOTH = ['linen', 'velvet', 'boucle', 'cotton', 'leather']
const METAL = ['metal', 'iron', 'chrome', 'steel']

// brown, tan and honey: an orange hue that is neither pale nor glowing
export const isWood = ([light, a, b]) => {
  const strength = Math.hypot(a, b)
  const hue = (Math.atan2(b, a) * 180) / Math.PI
  return hue > 25 && hue < 88 && strength > 9 && strength < 58 && light > 8 && light < 80
}
export const isGrey = ([, a, b]) => Math.hypot(a, b) < 9

// Dark wood in a photo is mostly shadow; in the light of a room it shows its
// brown
export const woodInLight = (color) => (color[0] < 26 ? color.map((value, i) => (i ? value * 1.25 : 26)) : color)

// The colour of a part in good light, from the colours of its pixels. Folds,
// shadows and the dark side pull the average down, so the darker pixels do
// not count, and neither do the brightest, which are reflections or sun.
export const inGoodLight = (colors) => {
  const sorted = colors.toSorted((p, q) => p[0] - q[0])
  const light = sorted.slice(Math.floor(sorted.length * 0.45), Math.max(1, Math.floor(sorted.length * 0.8)))
  return [0, 1, 2].map((i) => light.reduce((sum, lab) => sum + lab[i], 0) / light.length)
}
const colorOf = (cut, groups, k) => {
  const own = []
  for (let p = 0; p < cut.lab.length; p++) {
    if (!cut.inside[p]) continue
    const lab = cut.lab[p]
    let best = 0
    for (let g = 1; g < groups.length; g++) if (apartFrom(groups[g], lab) < apartFrom(groups[best], lab)) best = g
    if (best === k) own.push(lab)
  }
  return own.length ? inGoodLight(own) : groups[k].center
}

// Where on the piece a colour is found, measured on the finished shape:
//   share   how much of the surface it covers
//   low     how much of the lowest eighth is made of it
//   middle  its average height, 0 at the floor and 1 at the top
export const placeOf = ({ faces, owner, areas, middles }, count) => {
  let [bottom, top] = [Infinity, -Infinity]
  for (let f = 0; f < faces; f++) {
    bottom = Math.min(bottom, middles[f * 3 + 1])
    top = Math.max(top, middles[f * 3 + 1])
  }
  const places = Array.from({ length: count }, () => ({ share: 0, low: 0, middle: 0 }))
  let [all, down] = [0, 0]
  for (let f = 0; f < faces; f++) {
    const high = (middles[f * 3 + 1] - bottom) / (top - bottom)
    const place = places[owner[f]]
    place.share += areas[f]
    place.middle += areas[f] * high
    all += areas[f]
    if (high < 0.125) {
      place.low += areas[f]
      down += areas[f]
    }
  }
  return places.map(({ share, low, middle }) => ({ share: share / all, low: low / (down || 1), middle: share ? middle / share : 0.5 }))
}

// kind: the type of furniture, if it is known. said: the parts of the recipe
// that the user's words made (readWords), if there were any.
const guessLooks = ({ cut, groups, surface, kind, said = {} }) => {
  const places = placeOf(surface, groups.length)
  const words = Object.values(said).filter(Boolean)
  const cloth = words.find(({ material }) => CLOTH.includes(material))?.material
  const metal = words.find(({ material }) => METAL.includes(material))?.material
  const isSoft = SOFT.includes(kind) || Boolean(cloth)

  const looks = groups.map((_, k) => {
    const color = colorOf(cut, groups, k)
    const { share, low } = places[k]
    const carries = low > 0.5 && share < 0.6
    let material
    if (isWood(color) && !(isSoft && share > 0.6)) material = 'wood'
    else if (carries && metal) material = metal
    else if (carries && isGrey(color)) material = color[0] < 32 ? 'iron' : color[0] < 75 ? 'steel' : 'paint'
    else if (isSoft && !carries) material = cloth || 'linen'
    else material = 'paint'
    return { material, color: toHex(material === 'wood' ? woodInLight(color) : color), carries }
  })

  // names the user understands in the colour list, each only once
  const used = new Map()
  return looks.map(({ material, color, carries }, k) => {
    const word = CLOTH.includes(material) ? (places[k].share >= Math.max(...places.filter((_, i) => CLOTH.includes(looks[i].material)).map(({ share }) => share)) ? 'Cover' : 'Second cover') : carries ? (places[k].middle < 0.35 ? 'Legs' : 'Frame') : material === 'wood' ? 'Wood' : 'Body'
    used.set(word, (used.get(word) || 0) + 1)
    return { name: used.get(word) > 1 ? `${word} ${used.get(word)}` : word, material, color }
  })
}

export default guessLooks
