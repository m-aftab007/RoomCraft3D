// The doors of a room in the 3D view: which one is under the mouse, and how
// one swings when it is opened or closed.
//
// buildTrim.jsx hangs every door leaf in a "hinge" group and writes on it
// which door it is and where its gap in the wall begins and ends.

import * as THREE from 'three'

export const doorsOf = (room) => {
  const hinges = []
  room?.traverse((object) => object.userData.door && hinges.push(object))
  return hinges
}

const isShown = (object) => {
  for (let each = object; each; each = each.parent) if (!each.visible) return false
  return true
}

const [ray, back, spot] = [new THREE.Ray(), new THREE.Matrix4(), new THREE.Vector3()]

// How far along the ray the open doorway is, or null. An open leaf is seen
// from its thin edge, so the gap itself has to count as the door too.
const throughGap = (raycaster, hinge) => {
  const { from, to, height } = hinge.userData.door
  const wall = hinge.parent
  ray.copy(raycaster.ray).applyMatrix4(back.copy(wall.matrixWorld).invert())
  const far = -ray.origin.z / ray.direction.z // to the wall's line, where z is 0
  if (!(far > 0 && Number.isFinite(far))) return null
  ray.at(far, spot)
  return spot.x > from && spot.x < to && spot.y > 0 && spot.y < height ? far : null
}

// The door the raycaster points at, or null: { id, leaf }. leaf is false
// when only the open gap was hit. A door behind something else does not count.
export const doorAt = (raycaster, room) => {
  let found = null
  for (const hinge of doorsOf(room)) {
    const leaf = raycaster.intersectObject(hinge, true).find((hit) => isShown(hit.object))
    const gap = hinge.children.some(isShown) ? throughGap(raycaster, hinge) : null
    const far = Math.min(leaf?.distance ?? Infinity, gap ?? Infinity)
    if (far < (found?.far ?? Infinity)) found = { id: hinge.userData.door.id, leaf: leaf?.distance === far, far, hinge }
  }
  if (!found) return null
  const { hinge, id, leaf, far } = found
  const hidden = raycaster
    .intersectObject(room, true)
    .some((hit) => hit.distance < far - 0.05 && hit.object.isMesh && hit.object.parent !== hinge && isShown(hit.object))
  return hidden ? null : { id, leaf }
}
