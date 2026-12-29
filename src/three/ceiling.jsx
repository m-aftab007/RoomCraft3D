// The ceiling of every closed room.
//
// Seen from above it is not there, so the 3D view looks straight into the
// room. In walk mode the room is closed: the ceiling also stops the sun, which
// then only comes in through doors and windows, and a moulding runs along the
// top of the walls, so the eye can see where they end.

import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { inches } from '../lib/units.jsx'

// the moulding is two steps: [how far it stands out of the wall, how high]
const STEPS = [
  [inches(1.4), inches(4.5)],
  [inches(3.2), inches(2)],
]

// Along every side of the room. Half of each strip is inside the wall, so it
// does not matter which side of the line the room is on.
const buildMoulding = (outlines, height) => {
  const strips = []
  for (const corners of outlines) {
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % corners.length]
      const length = Math.hypot(b.x - a.x, b.y - a.y)
      for (const [out, high] of STEPS) {
        strips.push(
          new THREE.BoxGeometry(length + out * 2, high, out * 2)
            .rotateY(-Math.atan2(b.y - a.y, b.x - a.x))
            .translate((a.x + b.x) / 2, height - high / 2, (a.y + b.y) / 2),
        )
      }
    })
  }
  const mesh = new THREE.Mesh(mergeGeometries(strips), new THREE.MeshStandardMaterial({ color: '#f7f6f2', roughness: 0.6 }))
  for (const strip of strips) strip.dispose()
  mesh.receiveShadow = true
  mesh.visible = false
  return new THREE.Group().add(mesh) // the story shows and hides everything that is directly in the room
}

// A sheet has one visible side, and here that is the one below. The sheet is
// lit by what the floor and the walls throw back: no light in the scene
// shines upwards, so it gets a little glow of its own instead.
const buildCeiling = (outlines, height) => {
  const material = new THREE.MeshStandardMaterial({ color: '#f6f5f1', roughness: 0.95, emissive: '#fff4e6', emissiveIntensity: 0.3 })
  const sheets = outlines.map((corners) => {
    const mesh = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(corners.map((p) => new THREE.Vector2(p.x, p.y)))), material)
    mesh.rotation.x = Math.PI / 2
    mesh.position.y = height - 0.002
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial() // its own, see closeRoom
    return mesh
  })
  return { sheets, moulding: buildMoulding(outlines, height) }
}

// closed: walk mode. A room without closed walls has no ceiling.
// Only the sun is stopped. The soft light from all around (fineRender.jsx) goes
// on through it: in a real room it comes back from the walls and the ceiling,
// and it is what makes it dark under the sofa and in the corners.
export const closeRoom = (room, closed, sun) => {
  const { ceiling } = room.userData
  if (!ceiling) return
  for (const sheet of ceiling.sheets) {
    sheet.castShadow = closed
    sheet.onBeforeShadow = (renderer, object, camera, shadowCamera, geometry, material) => {
      material.depthWrite = shadowCamera === sun.shadow.camera
    }
  }
  ceiling.moulding.children[0].visible = closed
}

export default buildCeiling
