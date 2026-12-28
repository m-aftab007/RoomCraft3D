// Makes the border between two materials a smooth line.
//
// Every triangle belongs to one material, so where cloth meets wood in the
// middle of a smooth surface the border runs in a zigzag from triangle to
// triangle. Here each point is asked how much of each material lies around
// it, those answers are evened out, and the triangles on the border are cut
// where both are equally strong. Where the border runs in a groove it is
// left alone, because there it already is a clean line.

const ROUNDS = 5

// normals has a direction for every corner of every triangle. Returns new
// lists, and from: which of the old triangles each new one was cut from.
const cutLine = ({ position, index, normals, owner, links, count }) => {
  const points = position.length / 3
  const faces = index.length / 3

  // points where a border already follows a groove
  const fixed = new Uint8Array(points)
  for (let f = 0; f < faces; f++) {
    for (const [other, smooth] of links[f]) {
      if (owner[other] === owner[f] || smooth > 0.55) continue
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (index[f * 3 + i] === index[other * 3 + j]) fixed[index[f * 3 + i]] = 1
    }
  }

  // how much of every material lies around a point
  let field = new Float32Array(points * count)
  for (let f = 0; f < faces; f++) for (let i = 0; i < 3; i++) field[index[f * 3 + i] * count + owner[f]]++
  for (let round = 0; round <= ROUNDS; round++) {
    const next = round ? new Float32Array(field) : field
    if (round) {
      for (let f = 0; f < faces; f++) {
        for (let i = 0; i < 3; i++) {
          const [p, q] = [index[f * 3 + i] * count, index[f * 3 + ((i + 1) % 3)] * count]
          for (let k = 0; k < count; k++) next[p + k] += field[q + k] * 0.5
        }
      }
    }
    for (let p = 0; p < points; p++) {
      let sum = 0
      for (let k = 0; k < count; k++) sum += next[p * count + k]
      if (sum) for (let k = 0; k < count; k++) next[p * count + k] /= sum
    }
    field = next
  }
  const main = Uint8Array.from({ length: points }, (_, p) => {
    let best = 0
    for (let k = 1; k < count; k++) if (field[p * count + k] > field[p * count + best]) best = k
    return best
  })

  const out = { position: [...position], index: [], normals: [], owner: [], from: [] }
  const add = (f, name, corners) => {
    for (const { p, n } of corners) {
      out.index.push(p)
      out.normals.push(...n)
    }
    out.owner.push(name)
    out.from.push(f)
  }
  const cuts = new Map() // edge -> the point where it was cut
  const cutAt = (one, two, a, b) => {
    // where a and b are equally strong between the two corners
    const [d, e] = [one, two].map(({ p }) => field[p * count + a] - field[p * count + b])
    const t = Math.min(0.92, Math.max(0.08, d / (d - e || 1)))
    const key = Math.min(one.p, two.p) * points + Math.max(one.p, two.p)
    if (!cuts.has(key)) {
      cuts.set(key, out.position.length / 3)
      for (let i = 0; i < 3; i++) out.position.push(position[one.p * 3 + i] * (1 - t) + position[two.p * 3 + i] * t)
    }
    const n = one.n.map((value, i) => value * (1 - t) + two.n[i] * t)
    const long = Math.hypot(...n) || 1
    return { p: cuts.get(key), n: n.map((value) => value / long) }
  }

  for (let f = 0; f < faces; f++) {
    const corners = [0, 1, 2].map((i) => ({ p: index[f * 3 + i], n: [0, 1, 2].map((k) => normals[(f * 3 + i) * 3 + k]) }))
    const names = corners.map(({ p }) => main[p])
    if (corners.some(({ p }) => fixed[p])) add(f, owner[f], corners)
    else if (names[0] === names[1] && names[1] === names[2]) add(f, names[0], corners)
    else if (new Set(names).size === 3) add(f, owner[f], corners)
    else {
      // one corner alone against the other two
      const alone = names[0] === names[1] ? 2 : names[1] === names[2] ? 0 : 1
      const [top, left, right] = [corners[alone], corners[(alone + 1) % 3], corners[(alone + 2) % 3]]
      const [a, b] = [names[alone], names[(alone + 1) % 3]]
      const [one, two] = [cutAt(top, left, a, b), cutAt(top, right, a, b)]
      add(f, a, [top, one, two])
      add(f, b, [one, left, right])
      add(f, b, [one, right, two])
    }
  }
  return out
}

export default cutLine
