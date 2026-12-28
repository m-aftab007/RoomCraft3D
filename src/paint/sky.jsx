// The sky over the house in the 3D view (three/outdoors.jsx), as a map of the
// world unrolled: left to right is the way you face, bottom to top from
// straight down to straight up.
//
// The clouds are one flat layer high above the house, so they get smaller and
// closer together towards the horizon, like real ones.

import { blotches, clouds } from './noise.jsx'

const HORIZON = [219, 231, 238] // the haze over the lawn has this colour too
const ABOVE = [92, 145, 200]

const smooth = (low, high, x) => {
  const t = Math.min(1, Math.max(0, (x - low) / (high - low)))
  return t * t * (3 - 2 * t)
}

const sky = () => {
  const [w, h] = [2048, 1024]
  const n = 512
  const shape = clouds(n, n, 4, 4, 5, 19)
  const cover = blotches(n, n, 3, 3, 5)
  // the value of a layer between its pixels
  const at = (layer, u, v) => {
    const x = ((u % n) + n) % n
    const y = ((v % n) + n) % n
    const left = x | 0
    const top = (y | 0) * n
    const right = (left + 1) % n
    const below = (((y | 0) + 1) % n) * n
    const across = x - left
    const down = y - (y | 0)
    return (layer[top + left] * (1 - across) + layer[top + right] * across) * (1 - down) + (layer[below + left] * (1 - across) + layer[below + right] * across) * down
  }

  const colors = new Uint8Array(w * h * 4)
  let p = 0
  for (let y = 0; y < h; y++) {
    const up = ((y + 0.5) / h) * Math.PI - Math.PI / 2 // how far above the horizon, as an angle
    const blue = smooth(-0.02, 0.95, up)
    const far = up > 0.02 ? 95 / Math.tan(up) : 0
    for (let x = 0; x < w; x++, p += 4) {
      let white = 0
      let shade = 0
      if (up > 0.02) {
        const turn = (x / w) * Math.PI * 2
        const [u, v] = [Math.cos(turn) * far + 40, Math.sin(turn) * far + 160]
        const thick = at(shape, u, v) * 0.72 + at(cover, u * 0.35, v * 0.35) * 0.4
        white = smooth(0.54, 0.78, thick) * smooth(0.03, 0.2, up)
        shade = smooth(0.7, 0.95, thick) * 22 // the middle of a cloud is a little grey
      }
      for (let k = 0; k < 3; k++) {
        const clear = HORIZON[k] + (ABOVE[k] - HORIZON[k]) * blue
        colors[p + k] = Math.round(clear + (252 - shade - clear) * white * 0.92)
      }
      colors[p + 3] = 255
    }
  }
  return { width: w, height: h, colors }
}

export default sky
