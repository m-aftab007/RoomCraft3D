// Everything that is fixed to the walls: skirting boards along the floor,
// door leaves in their frames, and window frames with a sill.
//
// Small things, but they are what the eye uses to judge the size of a room.
// Without them a wall with a hole looks like a cardboard model.
//
// Each wall is worked on lying flat: x runs along the wall from its start, z
// across it (0 is the line the user drew) and y is up. onWall then puts the
// finished part in its place.

import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { wallLength } from '../canvas/geometry.jsx'
import wallSides, { acrossRange } from '../canvas/wallSides.jsx'
import { sizes } from '../paint/patterns.jsx'
import texture from '../maker/textures.jsx'
import { inches } from '../lib/units.jsx'

const SKIRTING = { height: inches(4), depth: inches(0.6) }
const FRAME = { width: inches(2.6), reach: inches(0.5) } // reach: how far a door frame stands out of the wall
const LEAF = { thick: inches(1.6), gap: 0.006, open: 88 } // open: degrees, for a door that is not closed
const BAR = 0.05 // the bars of a window frame

// a box from one corner to the opposite one
const block = ([x0, y0, z0], [x1, y1, z1], round = 0) => {
  const size = [x1 - x0, y1 - y0, z1 - z0]
  const box = round ? new RoundedBoxGeometry(...size, 2, Math.min(round, ...size.map((s) => s / 2.1))) : new THREE.BoxGeometry(...size)
  // a rounded box is made of loose triangles, a plain one is not; to be
  // joined they have to be alike
  const loose = box.index ? box.toNonIndexed() : box
  return loose.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
}

// Lays the wood pattern over a door in metres, with the grain running up it
const grainUp = (geometry, [long, wide]) => {
  const { position, normal, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const side = Math.abs(normal.getZ(i)) > 0.5 ? position.getX(i) : position.getZ(i)
    uv.setXY(i, position.getY(i) / long, side / wide)
  }
}

// Doors are veneered: the same wood as the furniture, but with a much
// quieter grain. The table's grain on something so large looks striped.
let veneer = null
const doorWood = () => {
  if (!veneer) {
    const { map } = texture('wood')
    const { width, height, data } = map.image
    const quiet = data.map((value, i) => (i % 4 === 3 ? 255 : 255 * 0.62 + value * 0.38))
    const picture = new THREE.DataTexture(quiet, width, height)
    picture.colorSpace = map.colorSpace
    picture.wrapS = picture.wrapT = THREE.RepeatWrapping
    picture.minFilter = THREE.LinearMipmapLinearFilter
    picture.magFilter = THREE.LinearFilter
    picture.generateMipmaps = true
    picture.anisotropy = map.anisotropy
    picture.needsUpdate = true
    veneer = { map: picture, size: [sizes.wood[0] * 1.3, sizes.wood[1] * 0.6] }
  }
  return veneer
}

const join = (shapes, material, grain) => {
  const mesh = new THREE.Mesh(mergeGeometries(shapes), material)
  if (grain) grainUp(mesh.geometry, grain)
  for (const shape of shapes) shape.dispose()
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

// the skirting of one wall, broken off at its doors
const skirting = (wall, doors, faces) => {
  const shapes = []
  for (const { at, towards } of faces) {
    let from = 0
    const stops = [...doors].sort((a, b) => a.offset - b.offset).map((d) => [d.offset - d.width / 2 - FRAME.width, d.offset + d.width / 2 + FRAME.width])
    for (const [left, right] of [...stops, [wallLength(wall), 0]]) {
      if (left - from > 0.02) {
        const z = [at, at + towards * SKIRTING.depth].sort((a, b) => a - b)
        shapes.push(block([from, 0, z[0]], [left, SKIRTING.height, z[1]]))
      }
      from = Math.max(from, right)
    }
  }
  return shapes
}

// the wooden frame around a door: two posts and the piece across the top
const doorFrame = ({ offset, width }, height, [a0, a1]) => {
  const [left, right] = [offset - width / 2, offset + width / 2]
  const [z0, z1] = [a0 - FRAME.reach, a1 + FRAME.reach]
  const inside = inches(0.7) // how much of the gap the frame takes
  return [
    block([left - FRAME.width, 0, z0], [left + inside, height + FRAME.width, z1], 0.005),
    block([right - inside, 0, z0], [right + FRAME.width, height + FRAME.width, z1], 0.005),
    block([left + inside, height - inside, z0], [right - inside, height + FRAME.width, z1], 0.005),
  ]
}

// The door itself, made closed with its hinges at x = 0: a frame of boards
// around two sunken panels. Returns the wood and the handles apart.
const doorLeaf = (width, height) => {
  const t = LEAF.thick
  const rail = Math.min(0.12, width * 0.16)
  const middle = height * 0.44
  const wood = [
    block([0, 0, 0], [rail, height, t], 0.004),
    block([width - rail, 0, 0], [width, height, t], 0.004),
    block([rail - 0.002, 0, 0], [width - rail + 0.002, rail * 1.7, t], 0.004),
    block([rail - 0.002, middle, 0], [width - rail + 0.002, middle + rail, t], 0.004),
    block([rail - 0.002, height - rail, 0], [width - rail + 0.002, height, t], 0.004),
    block([rail - 0.01, rail, t * 0.32], [width - rail + 0.01, height - rail + 0.01, t * 0.68]),
  ]
  const grip = (z, out) => {
    const x = width - rail * 0.5
    const y = middle + rail * 0.5
    const plate = new THREE.CylinderGeometry(0.024, 0.024, 0.008, 20).rotateX(Math.PI / 2).translate(x, y, z + out * 0.004)
    const neck = new THREE.CylinderGeometry(0.009, 0.009, 0.05, 12).rotateX(Math.PI / 2).translate(x, y, z + out * 0.028)
    const lever = new THREE.CapsuleGeometry(0.0095, 0.1, 4, 10).rotateZ(Math.PI / 2).translate(x - 0.045, y, z + out * 0.052)
    return [plate, neck, lever].map((shape) => shape.toNonIndexed())
  }
  return { wood, metal: [...grip(0, -1), ...grip(t, 1)] }
}

// a window's frame with a bar in the middle, and a sill that sticks out
const windowFrame = ({ offset, width }, bottom, top, [a0, a1], faces) => {
  const [left, right] = [offset - width / 2, offset + width / 2]
  const middle = (a0 + a1) / 2
  const [z0, z1] = [middle - 0.032, middle + 0.032]
  const shapes = [
    block([left, bottom, z0], [left + BAR, top, z1], 0.006),
    block([right - BAR, bottom, z0], [right, top, z1], 0.006),
    block([left, top - BAR, z0], [right, top, z1], 0.006),
    block([left, bottom, z0], [right, bottom + BAR, z1], 0.006),
  ]
  // one upright bar for about every metre of glass
  const panes = Math.max(1, Math.round(width / 0.75))
  for (let i = 1; i < panes; i++) {
    const x = left + (width / panes) * i
    shapes.push(block([x - BAR / 2, bottom, z0 + 0.006], [x + BAR / 2, top, z1 - 0.006], 0.006))
  }
  for (const { at, towards } of faces) {
    const z = [middle, at + towards * inches(1.6)].sort((a, b) => a - b)
    shapes.push(block([left - inches(1.2), bottom - inches(1), z[0]], [right + inches(1.2), bottom + 0.004, z[1]], 0.006))
  }
  return shapes
}

// Builds the trim of every wall. heights = { door, windowBottom, windowTop }
const buildTrim = (walls, openings, heights) => {
  const group = new THREE.Group()
  const sides = wallSides(walls)
  const paint = new THREE.MeshStandardMaterial({ color: '#f4f3ee', roughness: 0.42 })
  const grain = doorWood()
  const wood = new THREE.MeshStandardMaterial({ color: '#b27c4e', roughness: 0.5, map: grain.map })
  const brass = new THREE.MeshStandardMaterial({ color: '#d6a85a', roughness: 0.28, metalness: 1 })

  for (const wall of walls) {
    const length = wallLength(wall)
    if (length === 0) continue
    const { side } = sides.get(wall.id)
    const across = acrossRange(side)
    // the faces that look into a room: one for an outside wall, two for others
    const faces = [
      ...(side <= 0 ? [{ at: across[1], towards: 1 }] : []),
      ...(side >= 0 ? [{ at: across[0], towards: -1 }] : []),
    ]
    const mine = openings.filter((o) => o.wallId === wall.id)
    const doors = mine.filter((o) => o.type === 'door')

    const onWall = new THREE.Group()
    onWall.position.set(wall.start.x, 0, wall.start.y)
    onWall.rotation.y = -Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x)
    // cutaway.jsx takes these away when it lowers the wall below their top
    const add = (mesh, top) => {
      mesh.userData.wallBlock = { wallId: wall.id, top, whole: true }
      onWall.add(mesh)
    }

    const boards = skirting(wall, doors, faces)
    if (boards.length) add(join(boards, paint), SKIRTING.height)

    for (const opening of mine) {
      if (opening.type === 'window') {
        add(join(windowFrame(opening, heights.windowBottom, heights.windowTop, across, faces), paint), heights.windowTop)
        continue
      }
      add(join(doorFrame(opening, heights.door, across), paint), heights.door)

      // The leaf hangs on the wall's face on the side it opens to, at the
      // start of the gap, just like the plan draws it (drawPlan).
      const towards = opening.side || 1
      const inside = inches(0.7)
      const width = opening.width - inside * 2 - LEAF.gap * 2
      const leaf = doorLeaf(width, heights.door - inside - LEAF.gap * 2)
      const hinge = new THREE.Group()
      hinge.position.set(opening.offset - opening.width / 2 + inside + LEAF.gap, LEAF.gap, towards > 0 ? across[1] : across[0])
      hinge.rotation.y = opening.closed ? 0 : (-towards * LEAF.open * Math.PI) / 180
      // for a click on the door (doors.jsx) and for its swing (moves.jsx)
      hinge.userData.door = { id: opening.id, from: opening.offset - opening.width / 2, to: opening.offset + opening.width / 2, height: heights.door }
      for (const [shapes, material, size] of [[leaf.wood, wood, grain.size], [leaf.metal, brass]]) {
        const mesh = join(shapes, material, size)
        // closed, the leaf lies inside the wall's thickness
        if (towards > 0) mesh.position.z = -LEAF.thick
        mesh.userData.wallBlock = { wallId: wall.id, top: heights.door, whole: true }
        hinge.add(mesh)
      }
      onWall.add(hinge)
    }
    group.add(onWall)
  }
  return group
}

export default buildTrim
