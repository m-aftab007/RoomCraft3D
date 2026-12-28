// Colours the way eyes compare them.
//
// In red, green and blue the distance between two colours says little: a
// dark brown and a dark green are close together. In "Lab" the first number
// is how light a colour is and the other two are its hue, and equal
// distances look equally different.

const straight = Float32Array.from({ length: 256 }, (_, i) => (i <= 10 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4))
const curve = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)

// red, green, blue from 0 to 255 -> [light 0 to 100, green-red, blue-yellow]
export const toLab = (r, g, b) => {
  const [lr, lg, lb] = [straight[r], straight[g], straight[b]]
  const x = curve((lr * 0.4124 + lg * 0.3576 + lb * 0.1805) / 0.95047)
  const y = curve(lr * 0.2126 + lg * 0.7152 + lb * 0.0722)
  const z = curve((lr * 0.0193 + lg * 0.1192 + lb * 0.9505) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}

export const toHex = ([l, a, b]) => {
  const y = (l + 16) / 116
  const back = (t) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787)
  const [x, z] = [back(y + a / 500) * 0.95047, back(y - b / 200) * 1.08883]
  const real = back(y)
  const screen = (v) => {
    const value = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055
    return Math.round(Math.min(1, Math.max(0, value)) * 255).toString(16).padStart(2, '0')
  }
  return '#' + screen(x * 3.2406 - real * 1.5372 - z * 0.4986) + screen(-x * 0.9689 + real * 1.8758 + z * 0.0415) + screen(x * 0.0557 - real * 0.204 + z * 1.057)
}

// How different two colours are. Light counts less than hue here, because a
// fold in a white sofa is grey and still the same cloth.
const LIGHT = 0.5
export const apart = (p, q) => Math.hypot((p[0] - q[0]) * LIGHT, p[1] - q[1], p[2] - q[2])

// The same for two shades of one material: the sunny and the dark side of a
// wooden leg have the same hue and are equally strong for their lightness
const shadesApart = (p, q) => {
  const [c, d] = [Math.hypot(p[1], p[2]), Math.hypot(q[1], q[2])]
  if (c < 8 || d < 8) return Infinity // grey has no hue
  const turn = Math.abs(Math.atan2(p[2], p[1]) - Math.atan2(q[2], q[1]))
  const [s, t] = [c / Math.max(8, p[0]), d / Math.max(8, q[0])]
  return Math.hypot((Math.min(turn, 2 * Math.PI - turn) * 180) / Math.PI, (Math.abs(s - t) / Math.max(s, t)) * 40, (p[0] - q[0]) * 0.15)
}

// Sorts colours into groups of similar ones ("k-means"): the list of Lab
// colours is split around `count` centres, which then move to the middle of
// their group, again and again. Groups closer than `merge` become one.
// Returns [{ center, share, shades }], the largest first; shades are the
// centres of the groups that were joined.
export const groupColors = (colors, { count = 6, merge = 15 } = {}) => {
  if (!colors.length) return []
  // the first centres are colours far away from each other
  const centers = [colors[Math.floor(colors.length / 2)]]
  while (centers.length < count) {
    let best = null
    let far = 0
    for (let i = 0; i < colors.length; i += 7) {
      const near = Math.min(...centers.map((center) => apart(center, colors[i])))
      if (near > far) [best, far] = [colors[i], near]
    }
    if (!best || far < 6) break
    centers.push(best)
  }
  let groups = []
  for (let round = 0; round < 12; round++) {
    groups = centers.map(() => ({ sum: [0, 0, 0], n: 0 }))
    for (const color of colors) {
      let nearest = 0
      let least = Infinity
      for (let k = 0; k < centers.length; k++) {
        const off = apart(centers[k], color)
        if (off < least) [nearest, least] = [k, off]
      }
      const group = groups[nearest]
      for (let i = 0; i < 3; i++) group.sum[i] += color[i]
      group.n++
    }
    groups.forEach(({ sum, n }, k) => n && (centers[k] = sum.map((v) => v / n)))
  }
  const found = groups.map(({ n }, k) => ({ center: centers[k], n, shades: [centers[k]] })).filter(({ n }) => n > colors.length * 0.012)
  for (;;) {
    let pair = null
    let least = merge
    for (let i = 0; i < found.length; i++) {
      for (let j = i + 1; j < found.length; j++) {
        const [one, two] = [found[i].center, found[j].center]
        const off = Math.min(apart(one, two), shadesApart(one, two))
        if (off < least) [pair, least] = [[i, j], off]
      }
    }
    if (!pair) break
    const [one, two] = [found[pair[0]], found[pair[1]]]
    const n = one.n + two.n
    found[pair[0]] = { n, center: one.center.map((v, i) => (v * one.n + two.center[i] * two.n) / n), shades: [...one.shades, ...two.shades] }
    found.splice(pair[1], 1)
  }
  const all = found.reduce((sum, { n }) => sum + n, 0)
  return found.map(({ center, n, shades }) => ({ center, shades, share: n / all })).sort((a, b) => b.share - a.share)
}

// How different a colour is from a group: from the nearest of its shades
export const apartFrom = ({ shades }, color) => {
  let least = Infinity
  for (const shade of shades) least = Math.min(least, apart(shade, color))
  return least
}
