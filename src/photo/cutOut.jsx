// Finds the piece of furniture in a picture and cuts it out.
//
// Product photos and the pictures of the Image Studio have a plain
// background. It is found from the edge inwards, like the paint bucket of a
// drawing program: everything that looks like the edge and is reached
// without crossing a visible line belongs to the background. Soft shadows on
// the floor change slowly and are walked over, too.
//
// Returns { width, height, inside, lab, box, plain }:
//   inside   for every pixel 1 for furniture, 0 for background
//   lab      the colour of every pixel, see lab.jsx
//   box      the corners of the furniture: { left, top, right, bottom }
//   plain    false if the background is not plain, so inside is only a guess
//
// On a photo with a room behind the furniture the user draws a box around it.
// Then the paint bucket starts at the edge of that box, and separate.jsx
// looks once more at what it could not reach.

import { apart, groupColors, toLab } from './lab.jsx'
import separate from './separate.jsx'

const LONGEST = 420 // pixels are enough to find colours and outlines

const readPixels = (image) => {
  const scale = Math.min(1, LONGEST / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}

// Every group of touching pixels with the value `of` in a map of 0 and 1:
// [{ pixels }], the largest first
const islands = (map, width, height, of) => {
  const seen = new Uint8Array(map.length)
  const out = []
  for (let start = 0; start < map.length; start++) {
    if (seen[start] || map[start] !== of) continue
    const pixels = [start]
    seen[start] = 1
    for (let i = 0; i < pixels.length; i++) {
      const p = pixels[i]
      const x = p % width
      for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) {
        if (q >= 0 && q < map.length && !seen[q] && map[q] === of) {
          seen[q] = 1
          pixels.push(q)
        }
      }
    }
    out.push({ pixels })
  }
  return out.sort((a, b) => b.pixels.length - a.pixels.length)
}

// frame: the box of the user, { left, top, right, bottom } as shares of the
// picture from 0 to 1, or nothing
const cutOut = (image, frame) => {
  const { data, width, height } = readPixels(image)
  const size = width * height
  const lab = Array.from({ length: size }, (_, p) => toLab(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]))
  // the part of the picture that is looked at: all of it, or the user's box
  const area = {
    left: Math.floor((frame?.left ?? 0) * width), right: Math.min(width, Math.ceil((frame?.right ?? 1) * width)) - 1,
    top: Math.floor((frame?.top ?? 0) * height), bottom: Math.min(height, Math.ceil((frame?.bottom ?? 1) * height)) - 1,
  }
  let inside = new Uint8Array(size)
  for (let y = area.top; y <= area.bottom; y++) inside.fill(1, y * width + area.left, y * width + area.right + 1)

  // a picture that is already cut out
  let clear = 0
  for (let p = 0; p < size; p++) if (data[p * 4 + 3] < 128) clear++
  const hasHoles = clear > size * 0.05
  let plain = true

  if (hasHoles) for (let p = 0; p < size; p++) inside[p] &= data[p * 4 + 3] < 128 ? 0 : 1
  else {
    // what the edge of the picture looks like
    const rim = []
    for (let p = 0; p < size; p++) {
      const [x, y] = [p % width, (p / width) | 0]
      if (inside[p] && (x < area.left + 3 || y < area.top + 3 || x > area.right - 3 || y > area.bottom - 3)) rim.push(p)
    }
    const backs = groupColors(rim.map((p) => lab[p]), { count: 4, merge: 9 }).filter(({ share }) => share > 0.08)
    const off = (p) => Math.min(...backs.map(({ center }) => apart(center, lab[p])))
    plain = backs.length <= 3 && rim.filter((p) => off(p) < 9).length > rim.length * 0.85
    const grey = backs.every(({ center }) => Math.hypot(center[1], center[2]) < 9)

    // the paint bucket
    const queue = rim.filter((p) => off(p) < 9)
    for (const p of queue) inside[p] = 0
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i]
      const x = p % width
      for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) {
        if (q < 0 || q >= size || !inside[q]) continue
        const step = Math.hypot(lab[p][0] - lab[q][0], lab[p][1] - lab[q][1], lab[p][2] - lab[q][2])
        // like the edge, or a soft grey shadow on a grey or white floor
        const shadow = grey && step < 2.6 && Math.hypot(lab[q][1], lab[q][2]) < 9 && lab[q][0] > 45 && ((q / width) | 0) > (area.top + area.bottom) / 2
        if ((off(q) < 5 && step < 7) || (off(q) < 12 && step < 3.5) || shadow) {
          inside[q] = 0
          queue.push(q)
        }
      }
    }
    // gaps the bucket could not reach, like the one between the legs of a chair
    const looksEmpty = Uint8Array.from(inside, (value, p) => (value && off(p) < 4 ? 1 : 0))
    for (const { pixels } of islands(looksEmpty, width, height, 1)) {
      if (pixels.length < size * 0.0015) break
      for (const p of pixels) inside[p] = 0
    }
    if (frame || !plain) {
      const better = separate({ lab, width, height }, inside)
      // What it takes away has to touch the background. A spot in the middle
      // is a reflection on the furniture.
      const taken = Uint8Array.from(inside, (value, p) => (value && !better[p] ? 1 : 0))
      for (const { pixels } of islands(taken, width, height, 1)) {
        const open = pixels.some((p) => [p - 1, p + 1, p - width, p + width].some((q) => q >= 0 && q < size && !inside[q]))
        if (open) for (const p of pixels) better[p] = 0
        else for (const p of pixels) better[p] = 1
      }
      inside = better
      // and a hole in another colour than the background is no hole
      const empty = Uint8Array.from(inside, (value) => (value ? 0 : 1))
      for (const { pixels } of islands(empty, width, height, 1)) {
        const atEdge = pixels.some((p) => p % width <= area.left || p % width >= area.right || p / width < area.top + 1 || p / width >= area.bottom)
        const strange = pixels.filter((p) => off(p) > 14).length
        if (!atEdge && strange > pixels.length * 0.6) for (const p of pixels) inside[p] = 1
      }
    }
  }

  // Only the furniture itself: no dust, no small holes. Legs can be cut off
  // from the rest by a reflection, so everything of some size stays.
  const parts = islands(inside, width, height, 1)
  const largest = parts[0]?.pixels.length || 0
  inside = new Uint8Array(size)
  for (const { pixels } of parts) if (pixels.length > largest * 0.015) for (const p of pixels) inside[p] = 1
  for (const { pixels } of islands(inside, width, height, 0)) if (pixels.length < size * 0.0006) for (const p of pixels) inside[p] = 1

  const box = { left: width, top: height, right: 0, bottom: 0 }
  for (let p = 0; p < size; p++) {
    if (!inside[p]) continue
    const [x, y] = [p % width, (p / width) | 0]
    if (x < box.left) box.left = x
    if (x > box.right) box.right = x
    if (y < box.top) box.top = y
    if (y > box.bottom) box.bottom = y
  }
  const share = largest / size
  if (!frame && (share < 0.02 || share > 0.93)) plain = false
  return { width, height, inside, lab, box, plain }
}

export default cutOut
