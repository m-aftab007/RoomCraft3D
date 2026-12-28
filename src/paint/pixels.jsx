// The two ways the maker fills a picture, as plain lists of numbers: red,
// green, blue and see-through, 0 to 255, for one pixel after the other.
//
// Nothing here needs Three.js or the page. That is on purpose: painting takes
// a while, so it is done by a worker beside the page (paintAhead.jsx), and a
// worker should not have to load a whole 3D library for it.

// paint is asked for every pixel and writes [red, green, blue, see-through]
// (0 to 1) into the list it is given
export const colorsOf = (width, height, paint) => {
  const data = new Uint8Array(width * height * 4)
  const pixel = new Float64Array(4)
  for (let p = 0; p < width * height; p++) {
    pixel[3] = 1
    paint(p, p % width, (p / width) | 0, pixel)
    for (let i = 0; i < 4; i++) data[p * 4 + i] = Math.max(0, Math.min(255, pixel[i] * 255))
  }
  return data
}

// Turns a height for every pixel into a normal map: the steeper the surface
// is at a pixel, the more its colour leans away from the flat pale blue. The
// pixels at the edges look at the ones on the other side, so the pattern can
// be repeated.
export const bumpsOf = (heights, width, height, strength) => {
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    const row = y * width
    const above = ((y + height - 1) % height) * width
    const below = ((y + 1) % height) * width
    for (let x = 0; x < width; x++) {
      const left = x > 0 ? x - 1 : width - 1
      const right = x < width - 1 ? x + 1 : 0
      const nx = (heights[row + left] - heights[row + right]) * strength
      const ny = (heights[above + x] - heights[below + x]) * strength
      const length = Math.sqrt(nx * nx + ny * ny + 1)
      const p = (row + x) * 4
      data[p] = (nx / length / 2 + 0.5) * 255
      data[p + 1] = (ny / length / 2 + 0.5) * 255
      data[p + 2] = (1 / length / 2 + 0.5) * 255
      data[p + 3] = 255
    }
  }
  return data
}
