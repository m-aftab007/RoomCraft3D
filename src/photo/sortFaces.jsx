// Decides for every triangle of a shape which of the photo's main colours it
// has: the seat is white cloth, the frame is brown wood.
//
// 1. The shape is drawn from the camera of the photo with a number instead
//    of a colour on every triangle, so for each pixel of the photo it is
//    known which triangle it shows. The pixels vote for a colour.
// 2. Left and right are usually the same, so a triangle also counts the
//    votes of the one that mirrors it.
// 3. What the photo does not show at all is guessed: from what is seen at the
//    same height, because the frame under a seat goes all the way around, and
//    from what lies in front of it, because the back of a chair is usually
//    made like its front.
// 4. The surface is cut into small patches that end at edges and grooves,
//    and neighbouring patches persuade each other, but hardly across an
//    edge. So the border between two materials ends up in the seam, where
//    it belongs, and wrong votes from a shining spot disappear.
//
// The camera was found from the outline alone. Here it is improved a little:
// the best one is that for which the colours change exactly at the seams.

import * as THREE from 'three'
import { apartFrom } from './lab.jsx'
import numberPen from './numberPen.jsx'
import readSurface, { makePatches, spread } from './surface.jsx'

const SIZE = 1024 // pixels of the numbered drawing
const DRAFT = 384 // and of the quick ones to try out a camera
const BANDS = 90 // slices of the furniture for the guess by height
const BAND = 7 // so many triangles on both sides of a border may still move

// Lays the photo over a drawing: returns the pixel of the photo that lies
// under a pixel of the drawing, or -1. Both are stretched to the same size,
// because the shape is never exactly as wide and high as in the photo, and
// then every row a little more, so that the outlines meet.
const layOver = ({ inside, box: photo, width }, { at, box: { left, top, right, bottom } }) => {
  const [wide, high] = [photo.right - photo.left, photo.bottom - photo.top]
  const rows = Array.from({ length: bottom - top + 1 }, (_, i) => {
    const y = top + i
    const py = Math.round(photo.top + (i / (bottom - top)) * high)
    let [l, r, pl, pr] = [left, right, photo.left, photo.right]
    while (l < right && at(l, y) < 0) l++
    while (r > left && at(r, y) < 0) r--
    while (pl < photo.right && !inside[py * width + pl]) pl++
    while (pr > photo.left && !inside[py * width + pr]) pr--
    if (l >= r || pl >= pr) return null
    // where the left and the right end of this row lie, compared to where
    // they should be if both had exactly the same outline
    return [pl - (photo.left + ((l - left) / (right - left)) * wide), pr - (photo.left + ((r - left) / (right - left)) * wide), l, r]
  })
  const limit = wide * 0.05
  const middle = (list) => list.toSorted((a, b) => a - b)[list.length >> 1]
  const reach = Math.max(2, Math.round(rows.length / 60))
  const shift = rows.map((_, i) => {
    const near = rows.slice(Math.max(0, i - reach), i + reach + 1).filter(Boolean)
    if (!near.length) return [0, 0, left, right]
    return [0, 1, 2, 3].map((k) => middle(near.map((row) => row[k]))).map((value, k) => (k < 2 ? Math.min(limit, Math.max(-limit, value)) : value))
  })
  return (x, y) => {
    const [first, last, l, r] = shift[y - top] || [0, 0, left, right]
    const along = r > l ? Math.min(1, Math.max(0, (x - l) / (r - l))) : 0
    const px = Math.round(photo.left + ((x - left) / (right - left)) * wide + first + (last - first) * along)
    const py = Math.round(photo.top + ((y - top) / (bottom - top)) * high)
    return px >= photo.left && px <= photo.right && py >= photo.top && py <= photo.bottom && inside[py * width + px] ? py * width + px : -1
  }
}

// How much every pixel of the photo looks like each of the colours, and
// clear: 1 in the middle of a colour, near 0 on the border between two. The
// shape never fits the photo to the pixel, so where one colour ends is
// better decided by the grooves of the shape than by the photo.
const likesOf = ({ lab, inside, width, height }, groups) => {
  const n = groups.length
  const likes = new Float32Array(lab.length * n)
  const best = new Int8Array(lab.length).fill(-1)
  for (let p = 0; p < lab.length; p++) {
    if (!inside[p]) continue
    let sum = 1e-6
    for (let k = 0; k < n; k++) sum += likes[p * n + k] = Math.exp(-apartFrom(groups[k], lab[p]) / 7)
    for (let k = 0; k < n; k++) likes[p * n + k] /= sum
    best[p] = 0
    for (let k = 1; k < n; k++) if (likes[p * n + k] > likes[p * n + best[p]]) best[p] = k
  }
  const clear = new Float32Array(lab.length)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x
      if (best[p] < 0) continue
      let [same, all] = [0, 0]
      for (let v = Math.max(0, y - 3); v <= Math.min(height - 1, y + 3); v++) {
        for (let u = Math.max(0, x - 3); u <= Math.min(width - 1, x + 3); u++) {
          const other = best[v * width + u]
          if (other < 0) continue
          all++
          if (other === best[p]) same++
        }
      }
      clear[p] = Math.max(0.05, (same / all) * 2 - 1) ** 2
    }
  }
  return { likes, clear }
}

// Moves the camera a little until every patch shows only one colour
const adjust = (pen, start, cut, { likes }, n, { patch, patches }) => {
  const oneColor = (view) => {
    const drawing = pen.draw(view, DRAFT)
    const { at, box } = drawing
    const photoAt = layOver(cut, drawing)
    const counts = new Float32Array(patches * n)
    let all = 0
    for (let y = box.top; y <= box.bottom; y++) {
      for (let x = box.left; x <= box.right; x++) {
        const f = at(x, y)
        if (f < 0) continue
        all++
        const p = photoAt(x, y)
        if (p >= 0) for (let k = 0; k < n; k++) counts[patch[f] * n + k] += likes[p * n + k]
      }
    }
    let good = 0
    for (let i = 0; i < patches; i++) good += Math.max(...counts.subarray(i * n, i * n + n))
    return good / all
  }
  let best = { view: start, score: oneColor(start) }
  for (const step of [4, 2, 1]) {
    for (const [turn, rise, away] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [0, 0, 1.15], [0, 0, 0.87]]) {
      for (let go = 0; go < 3; go++) {
        const view = { turn: best.view.turn + turn * step, rise: best.view.rise + rise * step, away: Math.min(8, Math.max(1.35, best.view.away * away ** (step / 4))) }
        const score = oneColor(view)
        if (score <= best.score) break
        best = { view, score }
      }
    }
  }
  return best.view
}

// How much each triangle looks like each of the colours, and how sure that is
const countVotes = (drawing, cut, { likes, clear }, n, { faces, middles, normals, areas, mirror }) => {
  const { at, box, camera, size } = drawing
  const photoAt = layOver(cut, drawing)
  const direct = new Float32Array(faces * n)
  const seen = new Float32Array(faces)
  for (let y = box.top; y <= box.bottom; y++) {
    for (let x = box.left; x <= box.right; x++) {
      const f = at(x, y)
      const p = f < 0 ? -1 : photoAt(x, y)
      if (p < 0) continue
      for (let k = 0; k < n; k++) direct[f * n + k] += likes[p * n + k] * clear[p]
      seen[f] += clear[p]
    }
  }
  const votes = new Float32Array(faces * n)
  const sure = new Float32Array(faces)
  // what the visible sides of the furniture look like at every height
  const byHeight = new Float32Array(BANDS * n)
  const band = (f) => Math.min(BANDS - 1, Math.max(0, Math.floor((middles[f * 3 + 1] + 0.5) * BANDS)))
  const upright = (f) => Math.abs(normals[f * 3 + 1]) < 0.6
  const [spot, toEye] = [new THREE.Vector3(), new THREE.Vector3()]
  for (let f = 0; f < faces; f++) {
    const twin = mirror ? mirror[f] : -1
    const [own, other] = [seen[f], twin < 0 ? 0 : seen[twin] * 0.7]
    if (own + other === 0) continue
    for (let k = 0; k < n; k++) votes[f * n + k] = (direct[f * n + k] + (other ? direct[twin * n + k] * 0.7 : 0)) / (own + other)
    // a surface seen at a flat angle: the photo may be a pixel off there,
    // and that pixel already belongs to something else
    const look = own ? f : twin
    toEye.copy(camera.position).sub(spot.fromArray(middles, look * 3)).normalize()
    const facing = toEye.x * normals[look * 3] + toEye.y * normals[look * 3 + 1] + toEye.z * normals[look * 3 + 2]
    sure[f] = Math.min(1, (own + other) / 3) * Math.min(1, 0.01 + (Math.max(0, facing - 0.14) / 0.3) ** 2)
    if (upright(f)) for (let k = 0; k < n; k++) byHeight[band(f) * n + k] += votes[f * n + k] * areas[f]
  }
  for (let f = 0; f < faces; f++) {
    if (sure[f]) continue
    spot.fromArray(middles, f * 3).project(camera)
    const [x, y] = [Math.round(((spot.x + 1) / 2) * size), Math.round(((1 - spot.y) / 2) * size)]
    const p = photoAt(x, y)
    const slice = byHeight.subarray(band(f) * n, band(f) * n + n)
    const total = upright(f) ? slice.reduce((sum, value) => sum + value, 0) : 0
    // the guess by height counts more the clearer it is
    const level = total ? Math.max(0, (Math.max(...slice) / total - 0.55) / 0.45) : 0
    // what lies in front counts less the farther away it is
    const g = p < 0 ? -1 : at(x, y)
    const front = g < 0 ? 0 : Math.exp(-Math.hypot(middles[g * 3] - middles[f * 3], middles[g * 3 + 1] - middles[f * 3 + 1], middles[g * 3 + 2] - middles[f * 3 + 2]) / 0.12)
    for (let k = 0; k < n; k++) votes[f * n + k] = level + front ? ((total ? slice[k] / total : 0) * level + (p < 0 ? 0 : likes[p * n + k]) * front) / (level + front) : 1 / n
    sure[f] = 0.03 * (level + front)
  }
  return { votes, sure }
}

// Everybody has an opinion and listens to the neighbours, first a lot and
// then less and less. against[i * n + k] is what speaks against colour k,
// links[i] the neighbours as [other, how much it counts].
const agree = (count, n, against, links, rounds) => {
  let now = new Float32Array(count * n)
  let next = new Float32Array(count * n)
  const settle = (talk, heat) => {
    for (let i = 0; i < count; i++) {
      let least = Infinity
      const sum = Array(n).fill(0)
      for (let k = 0; k < n; k++) {
        sum[k] = against[i * n + k]
        if (talk) for (const [other, weight] of links[i]) sum[k] += weight * (1 - now[other * n + k])
        least = Math.min(least, sum[k])
      }
      let all = 0
      for (let k = 0; k < n; k++) all += next[i * n + k] = Math.exp((least - sum[k]) / heat)
      for (let k = 0; k < n; k++) next[i * n + k] /= all
    }
    ;[now, next] = [next, now]
  }
  settle(false, 1)
  for (let round = 0; round < rounds; round++) settle(true, 1.2 - (round / rounds) * 0.9)
  const owner = new Uint8Array(count)
  for (let i = 0; i < count; i++) for (let k = 1; k < n; k++) if (now[i * n + k] > now[i * n + owner[i]]) owner[i] = k
  return owner
}

// How many triangles away from the next border each triangle is, 99 for far
const bandOf = (owner, links) => {
  const steps = new Uint8Array(owner.length).fill(99)
  let front = []
  for (let f = 0; f < owner.length; f++) if (links[f].some(([other]) => owner[other] !== owner[f])) front.push(f)
  for (let step = 0; step < BAND; step++) {
    for (const f of front) steps[f] = step
    front = front.flatMap((f) => links[f].map(([other]) => other)).filter((f) => steps[f] === 99)
  }
  return steps
}

// Small spots of one colour in the middle of another are mistakes, unless
// the photo clearly shows them, like a brass knob on a door
const dropCrumbs = (owner, n, { faces, areas, links }, votes, sure, whole) => {
  const done = new Uint8Array(faces)
  for (let start = 0; start < faces; start++) {
    if (done[start]) continue
    const own = owner[start]
    const spot = [start]
    done[start] = 1
    const touches = new Float32Array(n)
    let [area, proof] = [0, 0]
    for (let i = 0; i < spot.length; i++) {
      const f = spot[i]
      area += areas[f]
      proof += votes[f * n + own] * (sure[f] > 0.2 ? 1 : 0) * areas[f]
      for (const [other, , length] of links[f]) {
        if (owner[other] !== own) touches[owner[other]] += length
        else if (!done[other]) {
          done[other] = 1
          spot.push(other)
        }
      }
    }
    if (area > whole * 0.012 || (proof > area * 0.6 && area > whole * 0.0006)) continue
    const most = touches.indexOf(Math.max(...touches))
    if (touches[most] > 0) for (const f of spot) owner[f] = most
  }
}

// groups: the main colours of the photo, from groupColors. Returns the
// surface (see surface.jsx) with owner, the group of every triangle.
const sortFaces = ({ renderer, shape, view, cut, groups }) => {
  const surface = readSurface(shape)
  const { faces, areas, links, normals, middles } = surface
  const n = groups.length
  const { patch, patches } = makePatches(surface)
  if (n === 1) return { ...surface, owner: new Uint8Array(faces), patch, patches, view }
  const likes = likesOf(cut, groups)
  const pen = numberPen(renderer, shape)
  const real = adjust(pen, view, cut, likes, n, { patch, patches })
  const { votes, sure } = countVotes(pen.draw(real, SIZE), cut, likes, n, surface)
  pen.dispose()

  // patches decide together
  const share = new Float32Array(patches * n)
  const weight = new Float32Array(patches)
  const area = new Float32Array(patches)
  for (let f = 0; f < faces; f++) {
    const p = patch[f]
    area[p] += areas[f]
    weight[p] += areas[f] * sure[f]
    for (let k = 0; k < n; k++) share[p * n + k] += votes[f * n + k] * areas[f] * sure[f]
  }
  const usual = areas.reduce((sum, one) => sum + one, 0) / patches
  const against = new Float32Array(patches * n)
  for (let p = 0; p < patches; p++) {
    const trust = area[p] ? (weight[p] / area[p]) * Math.min(1.6, Math.sqrt(area[p] / usual)) : 0
    for (let k = 0; k < n; k++) against[p * n + k] = -Math.log((weight[p] ? share[p * n + k] / weight[p] : 1 / n) * 0.86 + 0.14 / n) * trust * 1.7
  }
  const borders = Array.from({ length: patches }, () => new Map())
  for (let f = 0; f < faces; f++) {
    for (const [other, smooth, length] of links[f]) {
      if (patch[other] !== patch[f]) borders[patch[f]].set(patch[other], (borders[patch[f]].get(patch[other]) || 0) + length * (0.02 + smooth))
    }
  }
  // Seen as a whole, two patches can stand at an angle although the way from
  // one to the other is rounded, like where a post meets the seat.
  const [facing, middle] = [new Float32Array(patches * 3), new Float32Array(patches * 3)]
  for (let f = 0; f < faces; f++) {
    for (let i = 0; i < 3; i++) {
      facing[patch[f] * 3 + i] += normals[f * 3 + i] * areas[f]
      middle[patch[f] * 3 + i] += (middles[f * 3 + i] * areas[f]) / area[patch[f]]
    }
  }
  const joined = (p, q) => {
    const [n1, n2, way] = [facing, facing, middle].map((list, i) => new THREE.Vector3().fromArray(list, (i === 1 ? q : p) * 3))
    way.subVectors(new THREE.Vector3().fromArray(middle, q * 3), way)
    const angle = n1.angleTo(n2) || 0
    const inner = way.dot(n1) > 0
    return 0.02 + Math.exp(-((angle / (inner ? 0.45 : 1.8)) ** 2))
  }
  const edge = Math.sqrt(usual)
  const talks = borders.map((map, p) => [...map].map(([other, length]) => [other, Math.min(1.4, length / edge) * 1.05 * joined(p, other)]))
  const byPatch = agree(patches, n, against, talks, 300)

  // Then the borders are moved into the nearest groove: the triangles close
  // to a border are given up, and both colours grow back towards each other
  // until they meet at an edge.
  const whole = areas.reduce((sum, one) => sum + one, 0)
  const usualEdge = Math.sqrt(whole / faces) * 1.5
  const rough = Uint8Array.from(patch, (p) => byPatch[p])
  const free = bandOf(rough, links)
  const starts = []
  for (let f = 0; f < faces; f++) if (free[f] === 99) starts.push([f, rough[f]])
  const grown = spread(surface, starts, edge * 1.5)
  const first = rough.map((k, f) => (grown[f] < 0 ? k : grown[f]))

  // and at last every triangle listens to its neighbours once more, which
  // straightens the borders where there is no groove
  const steps = bandOf(first, links)
  const fine = new Float32Array(faces * n)
  for (let f = 0; f < faces; f++) {
    for (let k = 0; k < n; k++) fine[f * n + k] = (first[f] === k ? 0 : steps[f] === 99 ? 9 : 0.12 + 0.5 * (steps[f] / BAND)) - Math.log(votes[f * n + k] * 0.9 + 0.1 / n) * sure[f] * 0.2
  }
  const owner = agree(faces, n, fine, links.map((list) => list.map(([other, smooth, length]) => [other, Math.min(2, length / usualEdge) * (0.08 + smooth) * 1.5])), 60)
  dropCrumbs(owner, n, surface, votes, sure, whole)
  return { ...surface, owner, patch, patches, view: real }
}

export default sortFaces
