// The drawn plan the room of the landing page stands on: a green cutting
// mat with a grid in feet, and on it the walls, doors, windows, measurements
// and the outlines of the furniture, drawn line by line with a pencil.
//
// All lines are one mesh of thin ribbons. Every corner of it knows at which
// moment the pencil gets there, so the drawing can be shown up to any moment
// by changing one number, forwards and backwards.

import * as THREE from 'three'
import { MAJOR_EVERY, GRID_LINE, WALL_THICKNESS, getBounds, wallLength } from '../canvas/geometry.jsx'
import { footprints } from '../canvas/clearance.jsx'
import wallSides, { acrossRange } from '../canvas/wallSides.jsx'
import { formatLength } from '../lib/units.jsx'

const MARGIN = 1.3 // metres of mat around the room
const THICK = 0.07
const MINT = '#b4ead3'
const BRASS = '#f2bd62'

// ---------- what is drawn, in the order of the pencil ----------

// A round table is worked out with twelve corners, which is too few to draw
const rounded = (shape) => {
  const curve = new THREE.CatmullRomCurve3(shape.map(({ x, y }) => new THREE.Vector3(x, y, 0)), true)
  return curve.getPoints(48).slice(0, -1)
}

// The marks are lines { path: [[x, y], …], width, closed }, filled walls
// { fill: [[x, y] × 4] } and words { text, path, turn, size } that are
// written along their path. pace: how much time a mark gets for its length.
const marksOf = ({ walls, openings, furniture }) => {
  const marks = []
  const sides = wallSides(walls)
  const box = getBounds({ walls, furniture: [] })
  const line = (path, more) => marks.push({ path, width: 0.022, color: MINT, pace: 1, ...more })

  for (const wall of walls) {
    const length = wallLength(wall)
    const u = [(wall.end.x - wall.start.x) / length, (wall.end.y - wall.start.y) / length]
    const spot = (along, across) => [wall.start.x + u[0] * along - u[1] * across, wall.start.y + u[1] * along + u[0] * across]
    const { side } = sides.get(wall.id)
    const across = acrossRange(side)
    const [inner, outer] = side > 0 ? across : [...across].reverse()
    const mine = openings.filter(({ wallId }) => wallId === wall.id).sort((a, b) => a.offset - b.offset)
    // the pieces of wall between the gaps; at a corner the outer line is longer
    const stops = [0, ...mine.flatMap(({ offset, width }) => [offset - width / 2, offset + width / 2]), length]
    for (let i = 0; i < stops.length; i += 2) {
      const [from, to] = [stops[i], stops[i + 1]]
      const [a, b] = [from === 0 ? -WALL_THICKNESS : from, to === length ? length + WALL_THICKNESS : to]
      const path = [spot(from, inner), spot(to, inner), spot(b, outer), spot(a, outer)]
      line([...path, path[0]], { closed: true })
      marks.push({ fill: path, color: MINT, strength: 0.34 })
    }
    for (const { type, offset, width, side: towards = 1 } of mine) {
      const [a, b] = [offset - width / 2, offset + width / 2]
      if (type === 'window') {
        for (const at of [across[0], (across[0] + across[1]) / 2, across[1]]) line([spot(a, at), spot(b, at)], { width: 0.014, pace: 0.7 })
        continue
      }
      // the open door and the way it swings
      const at = towards > 0 ? across[1] : across[0]
      const arc = Array.from({ length: 25 }, (_, i) => (i / 24) * (Math.PI / 2)).map((turn) => spot(a + Math.sin(turn) * width, at + Math.cos(turn) * width * towards))
      line([spot(a, at), ...arc], { width: 0.016, pace: 0.8 })
    }
  }

  // measurements: the whole room at the top and the left, the door below
  const measure = (from, to, turn) => {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
    const length = Math.hypot(dx, dy)
    const [ux, uy] = [dx / length, dy / length]
    const tick = ([x, y]) => [[x - uy * 0.09, y + ux * 0.09], [x + uy * 0.09, y - ux * 0.09]]
    line(tick(from), { width: 0.016, color: BRASS, pace: 0.6 })
    line([from, to], { width: 0.014, color: BRASS, pace: 0.5 })
    line(tick(to), { width: 0.016, color: BRASS, pace: 0.6 })
    const size = length > 1.6 ? 0.25 : 0.17
    const [x, y] = [(from[0] + to[0]) / 2 + uy * size * 0.72, (from[1] + to[1]) / 2 - ux * size * 0.72]
    const half = size * 1.25
    marks.push({ text: formatLength(length), at: [x, y], path: [[x - ux * half, y - uy * half], [x + ux * half, y + uy * half]], turn, size, color: BRASS, pace: 0.8 })
  }
  const out = WALL_THICKNESS + 0.4
  measure([box.minX, box.minY - out], [box.maxX, box.minY - out], 0)
  measure([box.minX - out, box.maxY], [box.minX - out, box.minY], -Math.PI / 2)
  const front = walls.find((wall) => Math.abs(wall.start.y - box.maxY) < 0.01 && Math.abs(wall.end.y - box.maxY) < 0.01)
  const door = openings.find(({ type, wallId }) => type === 'door' && wallId === front?.id)
  if (door) {
    const middle = front.start.x + Math.sign(front.end.x - front.start.x) * door.offset
    const y = box.maxY + out + 0.16
    const stops = [box.minX, middle - door.width / 2, middle + door.width / 2, box.maxX].filter((x, i, all) => i === 0 || x - all[i - 1] > 0.45)
    for (let i = 1; i < stops.length; i++) measure([stops[i - 1], y], [stops[i], y], 0)
  }

  // the outlines of what stands on the floor
  for (const piece of furniture) {
    if (piece.lift > 0.02 || piece.recipe?.type === 'curtain') continue
    for (const shape of footprints(piece)) {
      const path = [...(shape.length > 6 ? rounded(shape) : shape), shape[0]].map(({ x, y }) => [x, y])
      line(path, { closed: true, width: 0.014, pace: 0.22, strength: piece.height < 0.06 ? 0.45 : 0.85 })
    }
  }
  return { marks, box }
}

const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])

// Gives every mark its time between 0 and 1, and says where the pencil is at
// any moment. Between two marks it is lifted and moves on quickly.
const schedule = (marks) => {
  const stops = [] // [time, x, y, lifted, writing]
  let now = 0
  let last = null
  for (const mark of marks) {
    if (mark.fill) {
      mark.times = [now]
      continue
    }
    const { path, pace, text } = mark
    if (last) now += distance(last, path[0]) * 0.12
    stops.push([now, ...path[0], false, Boolean(text)])
    mark.times = path.map((point, i) => {
      if (i === 0) return now
      now += distance(path[i - 1], point) * pace
      stops.push([now, ...point, false, Boolean(text)])
      return now
    })
    last = path.at(-1)
    stops.at(-1)[3] = true
  }
  for (const mark of marks) mark.times = mark.times.map((time) => time / now)
  for (const stop of stops) stop[0] /= now
  return (time) => {
    const next = Math.max(1, stops.findIndex(([when]) => when >= time))
    const [a, b] = [stops[next - 1], stops[next] || stops.at(-1)]
    const t = b[0] > a[0] ? Math.min(1, (time - a[0]) / (b[0] - a[0])) : 1
    const [x, y] = [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
    // writing goes up and down
    const wiggle = a[4] && !a[3] ? Math.sin(t * 40) * 0.05 : 0
    return { x: x + wiggle, y: y + wiggle, up: a[3] ? Math.sin(t * Math.PI) * Math.min(1, distance([a[1], a[2]], [b[1], b[2]])) : 0 }
  }
}

// ---------- the marks as a mesh ----------

// all words, one under the other in one picture
const ROW = 128
const lettering = (words) => {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = ROW * Math.max(1, words.length)
  const ctx = canvas.getContext('2d')
  ctx.font = '600 88px "Archivo Variable", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#ffffff'
  words.forEach(({ text }, i) => ctx.fillText(text, canvas.width / 2, ROW * (i + 0.53)))
  const picture = new THREE.CanvasTexture(canvas)
  picture.anisotropy = 8
  return { picture, wide: canvas.width / ROW, rows: Math.max(1, words.length) }
}

const buildMarks = (marks) => {
  const words = marks.filter((mark) => mark.text)
  const { picture, wide, rows } = lettering(words)
  const data = { position: [], time: [], soft: [], ink: [], uv: [] }
  const index = []
  const corner = ([x, y], time, soft, { color, strength = 1 }, uv = [-1, -1]) => {
    const { r, g, b } = new THREE.Color(color)
    data.position.push(x, 0.0025, y)
    data.time.push(time)
    data.soft.push(soft)
    data.ink.push(r, g, b, strength)
    data.uv.push(...uv)
    return data.time.length - 1
  }
  const quad = (a, b, c, d) => index.push(a, b, c, a, c, d)

  for (const mark of marks) {
    const { path, fill, text, times, width, closed } = mark
    if (fill) {
      // a wall is filled a moment after its outline is finished
      quad(...fill.map((point) => corner(point, times[0], 0.03, mark)))
      continue
    }
    if (text) {
      const row = words.indexOf(mark)
      const [cos, sin] = [Math.cos(mark.turn), Math.sin(mark.turn)]
      const [w, h] = [mark.size * 1.44 * wide, mark.size * 1.44]
      const place = (s, t) => {
        const [x, y] = [s * w, t * h]
        // the word fills only the middle of its row
        const time = times[0] + (times[1] - times[0]) * Math.min(1, Math.max(0, 0.5 + s * 2.6))
        return corner([mark.at[0] + x * cos - y * sin, mark.at[1] + x * sin + y * cos], time, 0.006, mark, [s + 0.5, 1 - (row + t + 0.5) / rows])
      }
      quad(place(-0.5, -0.5), place(0.5, -0.5), place(0.5, 0.5), place(-0.5, 0.5))
      continue
    }
    // a ribbon along the path, with its corners cut at an angle
    const n = path.length
    const pairs = path.map((point, i) => {
      const before = i > 0 ? path[i - 1] : closed ? path[n - 2] : null
      const after = i < n - 1 ? path[i + 1] : closed ? path[1] : null
      const normal = (a, b) => new THREE.Vector2(a[1] - b[1], b[0] - a[0]).normalize()
      const [one, two] = [normal(before || point, before ? point : after), normal(after ? point : before, after || point)]
      const across = one.clone().add(two).normalize()
      across.multiplyScalar(width / 2 / Math.max(0.7, across.dot(one)))
      return [1, -1].map((s) => corner([point[0] + across.x * s, point[1] + across.y * s], times[i], 0.001, mark))
    })
    for (let i = 1; i < n; i++) quad(pairs[i - 1][0], pairs[i][0], pairs[i][1], pairs[i - 1][1])
  }

  const geometry = new THREE.BufferGeometry().setIndex(index)
  for (const [name, size] of [['position', 3], ['time', 1], ['soft', 1], ['ink', 4], ['uv', 2]]) geometry.setAttribute(name, new THREE.Float32BufferAttribute(data[name], size))
  return { geometry, picture }
}

const vertexShader = `
attribute float time;
attribute float soft;
attribute vec4 ink;
varying float vTime;
varying float vSoft;
varying vec4 vInk;
varying vec2 vUv;
void main() {
  vTime = time;
  vSoft = soft;
  vInk = ink;
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const fragmentShader = `
uniform sampler2D words;
uniform float now;
varying float vTime;
varying float vSoft;
varying vec4 vInk;
varying vec2 vUv;
void main() {
  float drawn = clamp((now - vTime) / vSoft, 0.0, 1.0);
  if (drawn <= 0.0) discard;
  float cover = vUv.x < -0.5 ? 1.0 : texture2D(words, vUv).a;
  // what was only just drawn is still bright
  float fresh = (1.0 - smoothstep(0.0, 0.05, now - vTime)) * (1.0 - smoothstep(0.95, 1.0, now));
  gl_FragColor = vec4(vInk.rgb * (1.0 + fresh), vInk.a * drawn * cover);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

// ---------- the mat and the pencil ----------

// Five feet of the grid, which is repeated. The bright line is at the edges.
const matPicture = () => {
  const n = 640
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = n
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#17463a'
  ctx.fillRect(0, 0, n, n)
  for (let i = 0; i <= MAJOR_EVERY; i++) {
    const at = (i / MAJOR_EVERY) * n
    const major = i % MAJOR_EVERY === 0
    ctx.fillStyle = major ? 'rgb(140 210 185 / 0.4)' : 'rgb(120 190 165 / 0.17)'
    const wide = major ? 3.4 : 2
    ctx.fillRect(at - wide / 2, 0, wide, n)
    ctx.fillRect(0, at - wide / 2, n, wide)
  }
  const picture = new THREE.CanvasTexture(canvas)
  picture.colorSpace = THREE.SRGBColorSpace
  picture.wrapS = picture.wrapT = THREE.RepeatWrapping
  picture.anisotropy = 8
  return picture
}

const roundedRect = (w, h, r) => {
  const shape = new THREE.Shape()
  shape.moveTo(r, 0).lineTo(w - r, 0).quadraticCurveTo(w, 0, w, r).lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h).lineTo(r, h).quadraticCurveTo(0, h, 0, h - r).lineTo(0, r).quadraticCurveTo(0, 0, r, 0)
  return shape
}

// 2.35 m long, as if the room were a model on a table
export const buildPencil = () => {
  const pencil = new THREE.Group()
  const part = (geometry, y, look) => {
    const mesh = new THREE.Mesh(geometry.translate(0, y, 0), new THREE.MeshStandardMaterial({ roughness: 0.45, ...look }))
    mesh.castShadow = mesh.receiveShadow = true
    pencil.add(mesh)
  }
  // the tip is at 0 and the pencil goes up from there
  part(new THREE.CylinderGeometry(0.022, 0.003, 0.09, 16), 0.045, { color: '#2b2b2b', roughness: 0.35 })
  part(new THREE.CylinderGeometry(0.074, 0.022, 0.22, 24), 0.2, { color: '#dfb683', roughness: 0.8 })
  part(new THREE.CylinderGeometry(0.078, 0.078, 1.75, 6), 1.185, { color: '#d8922c', roughness: 0.3, flatShading: true })
  part(new THREE.CylinderGeometry(0.081, 0.081, 0.16, 24), 2.14, { color: '#d6a85a', roughness: 0.25, metalness: 1 })
  part(new THREE.CylinderGeometry(0.076, 0.076, 0.14, 24), 2.29, { color: '#c4604a', roughness: 0.9 })
  return pencil
}

const ease = (t) => t * t * (3 - 2 * t)

// Returns { group, draw(time) }. draw shows the drawing at a moment from 0
// (nothing yet) to 1 (finished, the pencil lies beside it).
const planSheet = async (design) => {
  // (for the digits: without that, or with a space, the browser also fetches
  // the files with the letters of other languages)
  await document.fonts.load('600 40px "Archivo Variable"', '0123456789').catch(() => {})
  const { marks, box } = marksOf(design)
  const tipAt = schedule(marks)
  const [w, h] = [box.maxX - box.minX + MARGIN * 2, box.maxY - box.minY + MARGIN * 2]
  const group = new THREE.Group()

  // the grid starts at the room's corner, so its squares can be counted
  const grid = matPicture()
  grid.repeat.setScalar(1 / (GRID_LINE * MAJOR_EVERY))
  grid.offset.set(-MARGIN * grid.repeat.x, -(h - MARGIN) * grid.repeat.y)
  const mat = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRect(w, h, 0.22), { depth: THICK, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 10 }),
    new THREE.MeshStandardMaterial({ map: grid, roughness: 0.82 }),
  )
  mat.rotation.x = -Math.PI / 2
  mat.position.set(box.minX - MARGIN, -THICK - 0.012, box.minY - MARGIN + h)
  mat.castShadow = mat.receiveShadow = true
  group.add(mat)

  const { geometry, picture } = buildMarks(marks)
  const uniforms = { words: { value: picture }, now: { value: 1 } }
  const sheet = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide }))
  sheet.renderOrder = -1 // walls that fade in are drawn over it
  group.add(sheet)

  // while it draws, the pencil leans over the line; then it lies on the mat
  const pencil = buildPencil()
  group.add(pencil)
  const lying = { at: new THREE.Vector3(box.maxX - 1.25, 0.08, box.maxY + 0.98), turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.12, Math.PI / 2, 'YXZ')) }
  const writing = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, -0.5, -0.62, 'YXZ'))
  const draw = (time) => {
    const now = time * 1.04 // the last marks need a moment to dry
    uniforms.now.value = now
    const { x, y, up } = tipAt(Math.min(1, now))
    // the pencil is picked up at the beginning and put back at the end
    const away = ease(Math.min(1, Math.max(1 - time / 0.04, (time - 0.96) / 0.04, 0)))
    pencil.position.set(x, 0.004 + up * 0.22, y).lerp(lying.at, away)
    pencil.position.y += Math.sin(away * Math.PI) * 0.8
    pencil.quaternion.copy(writing).slerp(lying.turn, away)
  }
  draw(1)
  return { group, draw }
}

export default planSheet
