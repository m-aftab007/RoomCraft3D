// Soft shadows that belong to the furniture itself.
//
// Where two cushions touch, under a seat or in the corner of a shelf, less
// light arrives, so those places are darker. Without that, everything seems
// to float. Working it out live is heavy for a normal laptop, so it is done
// once, when a piece is made, and stored as a grey value on every point.
//
// How: the piece is filled into a coarse 3D grid of small cells (like
// building blocks). Then every point looks at a small and a large box of
// cells just in front of it. The fuller those boxes are, the darker it gets.

const LONGEST = 56 // cells along the longest side

const BORDER = 2 // empty cells around the piece

// Marks the cells a triangle passes through, by walking over it in steps
// smaller than a cell. A piece can have a hundred thousand triangles, so
// there are only plain numbers here, no vectors.
//   at       the points of the shape, [x, y, z, x, y, z...] in metres
//   a, b, c  where the triangle's three corners start in that list
const fill = ({ cells, size, start, cell }, at, a, b, c) => {
  const [nx, ny] = size
  const [sx, sy, sz] = start
  const [ax, ay, az] = [at[a], at[a + 1], at[a + 2]]
  const [bx, by, bz] = [at[b], at[b + 1], at[b + 2]]
  const [cx, cy, cz] = [at[c], at[c + 1], at[c + 2]]
  const far = (x, y, z) => Math.sqrt(x * x + y * y + z * z)
  const longest = Math.max(far(ax - bx, ay - by, az - bz), far(bx - cx, by - cy, bz - cz), far(cx - ax, cy - ay, cz - az))
  const steps = Math.min(200, Math.ceil(longest / (cell * 0.7)) || 1)
  for (let i = 0; i <= steps; i++) {
    for (let j = 0; j <= steps - i; j++) {
      const u = i / steps
      const v = j / steps
      const w = 1 - u - v
      const x = Math.floor((ax * w + bx * u + cx * v - sx) / cell) + BORDER
      const y = Math.floor((ay * w + by * u + cy * v - sy) / cell) + BORDER
      const z = Math.floor((az * w + bz * u + cz * v - sz) / cell) + BORDER
      cells[(z * ny + y) * nx + x] = 1
    }
  }
}

// For every cell, how full the box of `reach` cells around it is, from 0 to
// 1. However large the box is, it only takes 8 look-ups: `sums` holds for
// each cell the total of everything before it, and a box is what is left when
// the totals beside it are taken away.
const sumUp = ({ cells, size: [nx, ny, nz] }) => {
  const sx = nx + 1
  const layer = sx * (ny + 1)
  const sums = new Float32Array(layer * (nz + 1))
  let cell = 0
  for (let z = 1; z <= nz; z++) {
    for (let y = 1; y <= ny; y++) {
      let row = 0
      let at = z * layer + y * sx + 1
      for (let x = 1; x <= nx; x++, at++) {
        row += cells[cell++]
        sums[at] = row + sums[at - sx] + sums[at - layer] - sums[at - layer - sx]
      }
    }
  }
  return (reach) => {
    const full = new Float32Array(cells.length)
    const whole = (reach * 2 + 1) ** 3
    let at = 0
    for (let z = 0; z < nz; z++) {
      const back = Math.max(0, z - reach) * layer
      const front = Math.min(nz, z + reach + 1) * layer
      for (let y = 0; y < ny; y++) {
        const low = Math.max(0, y - reach) * sx
        const high = Math.min(ny, y + reach + 1) * sx
        for (let x = 0; x < nx; x++) {
          const left = Math.max(0, x - reach)
          const right = Math.min(nx, x + reach + 1)
          const total =
            sums[front + high + right] - sums[front + high + left] - sums[front + low + right] - sums[back + high + right] +
            sums[front + low + left] + sums[back + high + left] + sums[back + low + right] - sums[back + low + left]
          full[at++] = total / whole
        }
      }
    }
    return full
  }
}

// How full it is at a place between the cells (counted in cells): the eight
// around it, blended. This is what keeps the shadows free of steps.
const between = (full, [nx, ny, nz], x, y, z) => {
  const [ix, iy, iz] = [Math.floor(x), Math.floor(y), Math.floor(z)]
  let sum = 0
  for (let i = 0; i < 8; i++) {
    const cx = ix + (i & 1)
    const cy = iy + ((i >> 1) & 1)
    const cz = iz + (i >> 2)
    if (cx < 0 || cy < 0 || cz < 0 || cx >= nx || cy >= ny || cz >= nz) continue
    sum += full[(cz * ny + cy) * nx + cx] * (1 - Math.abs(x - cx)) * (1 - Math.abs(y - cy)) * (1 - Math.abs(z - cz))
  }
  return sum
}

// Adds the finished grey as a colour to every geometry in the list. They are
// handled together, because a cushion must also be darkened by the frame.
//   solid   which of them block light (glass does not)
//   shiny   which of them are bare metal. Metal shows what is around it and
//           not how much light reaches it, so it is darkened much less.
const softShade = (geometries, { solid, shiny }, THREE) => {
  const box = new THREE.Box3()
  for (const geometry of geometries) box.union(new THREE.Box3().setFromBufferAttribute(geometry.attributes.position))
  const span = box.getSize(new THREE.Vector3())
  const cell = Math.max(0.012, Math.max(span.x, span.y, span.z) / LONGEST)
  const start = [box.min.x, Math.min(0, box.min.y), box.min.z]
  const size = [span.x, box.max.y - start[1], span.z].map((length) => Math.ceil(length / cell) + BORDER * 2 + 1)
  const grid = { cells: new Uint8Array(size[0] * size[1] * size[2]), size, start, cell }

  geometries.forEach(({ attributes, index }, g) => {
    if (!solid[g]) return
    const corner = index.array
    for (let i = 0; i < corner.length; i += 3) fill(grid, attributes.position.array, corner[i] * 3, corner[i + 1] * 3, corner[i + 2] * 3)
  })
  const fullness = sumUp(grid)
  const [small, large] = [1, 4] // how far the two boxes reach, in cells
  const [nearby, around] = [fullness(small), fullness(large)]

  geometries.forEach((geometry, g) => {
    const { position, normal, shade } = geometry.attributes
    const [at, n] = [position.array, normal.array]
    const strength = shiny[g] ? 0.35 : 1
    const colors = new Float32Array(position.count * 3)
    // looked at from just in front of the point that starts at i
    const seen = (full, reach, i) => {
      const away = (reach + 1.1) * cell
      const place = (k) => (at[i + k] + n[i + k] * away - start[k]) / cell + BORDER - 0.5
      return between(full, size, place(0), place(1), place(2))
    }
    for (let i = 0; i < colors.length; i += 3) {
      // close to the floor and facing down or sideways: a little darker too
      const low = Math.max(0, 1 - at[i + 1] / 0.22) * (1 - Math.max(0, n[i + 1])) * 0.34
      const dark = seen(nearby, small, i) * 0.95 + seen(around, large, i) * 1.35 + low
      colors.fill(Math.max(0.32, 1 - dark * strength) * shade.array[i / 3], i, i + 3)
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geometry.deleteAttribute('shade')
  })
}

export default softShade
