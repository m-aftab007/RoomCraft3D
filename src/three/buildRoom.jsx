// Turns the room from the store into Three.js objects.
//
// This is the 3D twin of drawPlan: it gets the same walls, openings and
// furniture and builds a picture of them, only as meshes instead of canvas
// lines. It reads no store and knows nothing about React.
//
// The work is done by the files next to this one:
//   buildWalls      walls with door and window gaps
//   buildTrim       skirting boards, doors and window frames
//   floors          boards, tiles, marble...
//   softEdges       the dark rims where walls and floor meet
//   buildFurniture  one piece of furniture (made, model or box)
//   loadModel       loading and fitting GLTF models
//   dispose         giving graphics memory back

import * as THREE from 'three'
import { WALL_THICKNESS, getBounds } from '../canvas/geometry.jsx'
import { roomOutlines } from '../canvas/wallSides.jsx'
import buildWalls, { WALL_HEIGHT } from './buildWalls.jsx'
import buildFurniture from './buildFurniture.jsx'
import dispose from './dispose.jsx'
import { layFloor } from './floors.jsx'
import { wallRims } from './softEdges.jsx'

// onChange is called when a furniture model has finished loading and has
// been put in the room, so the caller knows the picture needs to be made again.
// tightFloor is for the export photo: a plan with no closed room then gets a
// floor that ends at the walls. (The grass around the house in the 3D view
// is not part of the room, see outdoors.jsx.)
// the colour for the top of the walls: the wall colour, 20% darker
export const wallTop = (wallColor) => new THREE.Color(wallColor).multiplyScalar(0.8)

const FLOOR_LIFT = 0.005 // floors sit 5 mm above the grass, so the two never flicker into each other

// A flat rectangle lying on the ground, around a box from getBounds, with
// `margin` added to its width and its depth.
const sheet = (box, margin, material, lift) => {
  const [width, depth] = [box.maxX - box.minX + margin, box.maxY - box.minY + margin]
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material)
  // the floor patterns are measured in metres
  const { uv } = mesh.geometry.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width, uv.getY(i) * depth)
  mesh.rotation.x = -Math.PI / 2 // a plane is made standing up, this lays it down
  mesh.position.set((box.minX + box.maxX) / 2, lift, (box.minY + box.maxY) / 2)
  mesh.receiveShadow = true
  return mesh
}

// One room's floor, cut to the room's outline. A Shape is drawn flat (x and
// y); laying it down turns its y into -z, so the plan's y goes in as -y.
const roomFloor = (corners, material) => {
  const shape = new THREE.Shape(corners.map((p) => new THREE.Vector2(p.x, -p.y)))
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), material)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = FLOOR_LIFT
  mesh.receiveShadow = true
  return mesh
}

// The ceiling, seen only from below: a sheet has one visible side, so from
// above you still look straight into the room. It casts no shadow, or the
// sun would never get in.
const roomCeiling = (corners, material) => {
  const shape = new THREE.Shape(corners.map((p) => new THREE.Vector2(p.x, p.y)))
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), material)
  mesh.rotation.x = Math.PI / 2
  mesh.position.y = WALL_HEIGHT - 0.002
  return mesh
}

const buildRoom = ({ walls, openings, furniture, wallColor, floorColor, floorStyle, tightFloor = false }, onChange) => {
  const room = new THREE.Group()

  // MeshStandardMaterial is Three.js's PBR material, it reacts to light the
  // way real surfaces do. All walls share one material and the floor has its
  // own. They are kept on the room, so a colour change only has to set the
  // material's colour instead of building the whole room again.
  const wallMaterial = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.92 })
  const floorMaterial = new THREE.MeshStandardMaterial()
  layFloor(floorMaterial, { floorColor, floorStyle })
  // the top of the walls: the wall colour a little darker (see buildWalls)
  const topMaterial = new THREE.MeshStandardMaterial({ color: wallTop(wallColor) })
  room.userData.wallMaterial = wallMaterial
  room.userData.topMaterial = topMaterial
  room.userData.floorMaterial = floorMaterial

  // Every closed room gets a floor of its own shape, inside its walls. A
  // plan with no closed room yet (a few loose walls, or only furniture)
  // gets one flat sheet a little larger than everything instead.
  const outlines = roomOutlines(walls)
  if (outlines.length > 0) {
    // no light in the scene shines upwards, but a real ceiling is lit by what
    // the floor and the walls throw back: that is the little glow of its own
    const ceiling = new THREE.MeshStandardMaterial({ color: '#f6f5f1', roughness: 0.95, emissive: '#fff4e6', emissiveIntensity: 0.3 })
    for (const corners of outlines) room.add(roomFloor(corners, floorMaterial), roomCeiling(corners, ceiling))
  } else {
    const tight = tightFloor && walls.length > 0
    const box = getBounds({ walls, furniture: tight ? [] : furniture })
    const margin = tight ? WALL_THICKNESS * 2 : 2 // walls stand outside the lines: one thickness on each side
    room.add(sheet(box, margin, floorMaterial, FLOOR_LIFT))
  }

  room.add(buildWalls(walls, openings, wallMaterial, topMaterial))
  if (walls.length > 0) room.add(wallRims(walls))
  for (const piece of furniture) room.add(buildFurniture(piece, room, walls, onChange))

  return room
}

// Called when a room is replaced or the 3D view is closed. The flag tells
// models that are still loading not to add themselves to a room that is gone.
export const disposeRoom = (room) => {
  room.userData.disposed = true
  dispose(room)
}

export default buildRoom
