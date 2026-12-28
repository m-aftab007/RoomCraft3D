// A yellow cushion is bright where the light falls on it and nearly brown in
// the shade, so sorting the colours of a photo finds too many of them. But
// two materials meet in a seam, a groove or at an edge, and light and shade
// do not care where those are. So two colours of nearly the same hue become
// one if the border between them runs across a smooth surface.
//
// On a sofa the sun may also shine on exactly one cushion. There two colours
// of the same hue are one cover, except for what the sofa stands on.

import { SOFT, placeOf } from './guessLooks.jsx'

const SEAM = 0.3 // so much of a border has to lie on edges to be a real one
const TURN = 20 // degrees: colours whose hue differs more are never joined

const hueApart = (p, q) => {
  // grey has no hue; it goes with another grey, or with a very pale colour
  if (Math.hypot(p[1], p[2]) < 7 || Math.hypot(q[1], q[2]) < 7) return Math.hypot(p[1] - q[1], p[2] - q[2]) < 8 ? 0 : 180
  const turn = Math.abs(Math.atan2(p[2], p[1]) - Math.atan2(q[2], q[1]))
  return (Math.min(turn, 2 * Math.PI - turn) * 180) / Math.PI
}

// surface: with owner, the group of every triangle. groups: from groupColors.
// kind: which furniture it is. Returns both with the joined groups.
const joinShades = (surface, groups, kind) => {
  const { faces, links } = surface
  const owner = Uint8Array.from(surface.owner)
  const list = groups.map((group) => ({ ...group }))
  for (;;) {
    const places = placeOf({ ...surface, owner }, groups.length)
    const borders = new Map()
    for (let f = 0; f < faces; f++) {
      for (const [other, smooth, length] of links[f]) {
        const [a, b] = [owner[f], owner[other]]
        if (a >= b) continue
        const border = borders.get(a * 16 + b) || { a, b, length: 0, sharp: 0 }
        border.length += length
        border.sharp += length * (1 - smooth)
        borders.set(a * 16 + b, border)
      }
    }
    // the two that are most alike first
    const [join] = [...borders.values()]
      .map((border) => ({ ...border, turn: hueApart(list[border.a].center, list[border.b].center) }))
      .filter(({ a, b, length, sharp, turn }) => {
        const smaller = places[a].share < places[b].share ? places[a] : places[b]
        const cover = SOFT.includes(kind) && turn < 15 && smaller.low < 0.35
        return length > 0.05 && turn < TURN && (cover || sharp / length < SEAM)
      })
      .sort((p, q) => p.turn - q.turn)
    if (!join) break
    const [one, two] = [list[join.a], list[join.b]]
    const share = one.share + two.share
    list[join.a] = { share, shades: [...one.shades, ...two.shades], center: one.center.map((v, i) => (v * one.share + two.center[i] * two.share) / share) }
    list[join.b] = null
    for (let f = 0; f < faces; f++) if (owner[f] === join.b) owner[f] = join.a
  }
  // colours that no triangle has are left out, and the rest gets new numbers
  const used = list.map((group, k) => (group && owner.includes(k) ? k : -1)).filter((k) => k >= 0)
  return { surface: { ...surface, owner: owner.map((k) => used.indexOf(k)) }, groups: used.map((k) => list[k]) }
}

export default joinShades
