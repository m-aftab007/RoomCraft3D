// Looks a second time at a photo with a room behind the furniture. The paint
// bucket (cutOut.jsx) has taken away the walls and the floor it could reach;
// a carpet, a shadow or a plant may still be left.
//
// The colours of what is out and what is still in are sorted into a few
// groups each. A pixel that looks more like the outside belongs to the
// background, and pixels that look alike persuade their neighbours, so the
// border comes to lie on a visible line. With the better guess it starts
// again, a few times.

import { apart, groupColors } from './lab.jsx'

const NEAR = 60 // how different two colours may be, squared, to stick together

// first: for every pixel 1 for furniture and 0 for background. Returns a
// better one; what is background stays background.
const separate = ({ lab, width, height }, first) => {
  const size = width * height
  const inside = Uint8Array.from(first)
  const spots = [...inside.keys()].filter((p) => inside[p])
  if (spots.length < 50 || spots.length > size * 0.97) return inside

  // how strongly a pixel sticks to the one on its right and the one below
  const stick = [1, width].map((step) => {
    const list = new Float32Array(size)
    for (let p = 0; p + step < size; p++) {
      const [a, b] = [lab[p], lab[p + step]]
      list[p] = 1.6 * Math.exp(-((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) / NEAR)
    }
    return list
  })
  const cost = (groups, color) => {
    let least = Infinity
    for (const { center, share } of groups) least = Math.min(least, (apart(center, color) / 6) ** 2 / 2 - Math.log(share + 0.02))
    return least
  }

  for (let round = 0; round < 3; round++) {
    const sample = (value) => {
      const list = []
      for (let p = 0; p < size; p += 7) if (inside[p] === value) list.push(lab[p])
      return groupColors(list, { count: 8, merge: 5 })
    }
    const [seen, back] = [sample(1), sample(0)]
    // a colour of the background that is still inside does not count as one
    // of the furniture, unless most of the furniture has it
    const own = seen.filter(({ center }) => back.every((other) => apart(center, other.center) > 5))
    const front = own.reduce((sum, { share }) => sum + share, 0) > 0.4 ? own : seen
    if (!front.length || !back.length) break
    const pull = new Float32Array(size) // above 0: rather background
    for (const p of spots) pull[p] = Math.min(5, Math.max(-5, cost(front, lab[p]) - cost(back, lab[p])))
    let now = Float32Array.from(inside)
    for (let turn = 0; turn < 14; turn++) {
      const next = new Float32Array(now)
      for (const p of spots) {
        let sum = -pull[p]
        if (p % width) sum += stick[0][p - 1] * (now[p - 1] * 2 - 1)
        if ((p + 1) % width) sum += stick[0][p] * (now[p + 1] * 2 - 1)
        if (p >= width) sum += stick[1][p - width] * (now[p - width] * 2 - 1)
        if (p + width < size) sum += stick[1][p] * (now[p + width] * 2 - 1)
        next[p] = 1 / (1 + Math.exp(-sum * 1.4))
      }
      now = next
    }
    for (const p of spots) inside[p] = now[p] > 0.5 ? 1 : 0
  }
  return inside
}

export default separate
