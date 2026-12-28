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

// Counts how full any box of the grid is with only 8 look-ups, however large
// the box: each cell of `sums` holds the total of everything before it.
const sumUp = (cells, [nx, ny, nz]) => {
  const [sx, sy] = [nx + 1, ny + 1]
  const sums = new Float32Array(sx * sy * (nz + 1))
  const at = (x, y, z) => (z * sy + y) * sx + x
  for (let z = 1; z <= nz; z++) {
    for (let y = 1; y <= ny; y++) {
      let row = 0
      for (let x = 1; x <= nx; x++) {
        row += cells[((z - 1) * ny + y - 1) * nx + x - 1]
        sums[at(x, y, z)] = row + sums[at(x, y - 1, z)] + sums[at(x, y, z - 1)] - sums[at(x, y - 1, z - 1)]
      }
    }
  }
  return (x0, y0, z0, x1, y1, z1) => {
    const [a, b, c] = [Math.max(0, x0), Math.max(0, y0), Math.max(0, z0)]
    const [d, e, f] = [Math.min(nx, x1), Math.min(ny, y1), Math.min(nz, z1)]
    if (d <= a || e <= b || f <= c) return 0
    const total =
      sums[at(d, e, f)] - sums[at(a, e, f)] - sums[at(d, b, f)] - sums[at(d, e, c)] +
      sums[at(a, b, f)] + sums[at(a, e, c)] + sums[at(d, b, c)] - sums[at(a, b, c)]
    return total / ((x1 - x0) * (y1 - y0) * (z1 - z0))
  }
}

// Marks the cells a triangle passes through, by walking over it in steps
// smaller than a cell
const fill = (cells, size, toCell, a, b, c, cell) => {
  const steps = Math.min(200, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / (cell * 0.7)) || 1)
  for (let i = 0; i <= steps; i++) {
    for (let j = 0; j <= steps - i; j++) {
      const [u, v] = [i / steps, j / steps]
      const w = 1 - u - v
      const x = toCell(a.x * w + b.x * u + c.x * v, 0)
      const y = toCell(a.y * w + b.y * u + c.y * v, 1)
      const z = toCell(a.z * w + b.z * u + c.z * v, 2)
      cells[(z * size[1] + y) * size[0] + x] = 1
    }
  }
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
  const border = 2
  const start = [box.min.x, Math.min(0, box.min.y), box.min.z]
  const size = [span.x, box.max.y - start[1], span.z].map((length) => Math.ceil(length / cell) + border * 2 + 1)
  const toCell = (value, axis) => Math.floor((value - start[axis]) / cell) + border

  const cells = new Float32Array(size[0] * size[1] * size[2])
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  geometries.forEach((geometry, g) => {
    if (!solid[g]) return
    const { position } = geometry.attributes
    const { index } = geometry
    for (let i = 0; i < index.count; i += 3) {
      a.fromBufferAttribute(position, index.getX(i))
      b.fromBufferAttribute(position, index.getX(i + 1))
      c.fromBufferAttribute(position, index.getX(i + 2))
      fill(cells, size, toCell, a, b, c, cell)
    }
  })
  const fullness = sumUp(cells, size)
  const [nx, ny, nz] = size

  // For every cell, how full the box of `reach` cells around it is. Asked
  // once per cell, so each point of the surface afterwards only has to blend
  // the eight cells around it, which also keeps the shadows free of steps.
  const blur = (reach) => {
    const out = new Float32Array(cells.length)
    for (let z = 0; z < nz; z++) {
      for (let y = 0; y < ny; y++) {
        for (let x = 0; x < nx; x++) {
          out[(z * ny + y) * nx + x] = fullness(x - reach, y - reach, z - reach, x + reach + 1, y + reach + 1, z + reach + 1)
        }
      }
    }
    return (p, n) => {
      // looked at from just in front of the surface
      const away = (reach + 1.1) * cell
      const [fx, fy, fz] = [p.x + n.x * away, p.y + n.y * away, p.z + n.z * away].map((v, axis) => (v - start[axis]) / cell + border - 0.5)
      const [ix, iy, iz] = [Math.floor(fx), Math.floor(fy), Math.floor(fz)]
      let sum = 0
      for (let i = 0; i < 8; i++) {
        const [dx, dy, dz] = [i & 1, (i >> 1) & 1, i >> 2]
        const [x, y, z] = [ix + dx, iy + dy, iz + dz]
        if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) continue
        sum += out[(z * ny + y) * nx + x] * Math.abs(1 - dx - (fx - ix)) * Math.abs(1 - dy - (fy - iy)) * Math.abs(1 - dz - (fz - iz))
      }
      return sum
    }
  }
  const [nearby, around] = [blur(1), blur(4)]

  geometries.forEach((geometry, g) => {
    const { position, normal, shade } = geometry.attributes
    const strength = shiny[g] ? 0.35 : 1
    const colors = new Float32Array(position.count * 3)
    for (let i = 0; i < position.count; i++) {
      a.fromBufferAttribute(position, i)
      b.fromBufferAttribute(normal, i)
      const near = nearby(a, b)
      const far = around(a, b)
      // close to the floor and facing down or sideways: a little darker too
      const low = Math.max(0, 1 - a.y / 0.22) * (1 - Math.max(0, b.y)) * 0.34
      const light = Math.max(0.32, 1 - (near * 0.95 + far * 1.35 + low) * strength) * shade.getX(i)
      colors.fill(light, i * 3, i * 3 + 3)
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geometry.deleteAttribute('shade')
  })
}

export default softShade
