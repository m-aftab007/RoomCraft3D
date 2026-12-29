// Selecting and moving furniture in the 3D view with the mouse.
//
//   click a piece          select it (the same selection as in the 2D plan)
//   drag a piece           slide it across the floor; it stops at walls and
//                          other pieces, and slides along one it is pushed against
//   click a door           select it (its Open and Close button is in SelectionBar)
//   click empty space      clear the selection
//   drag empty space       turn the camera, as before (OrbitControls)
//
// Finding what is under the mouse is called raycasting: a ray is shot from
// the camera through the mouse point, and Three.js lists every mesh it hits,
// nearest first.
//
// While a piece is dragged only its Three.js object moves. The store is
// written once, when the mouse is let go. Writing on every mouse move would
// rebuild the whole room (and fit every model again) many times a second,
// and would also fill the undo history with tiny steps.

import * as THREE from 'three'
import useRoomStore from '../store/useRoomStore.jsx'
import useEditorStore from '../store/useEditorStore.jsx'
import { wallBands } from '../canvas/wallSides.jsx'
import { hitsAny, obstacles } from '../canvas/clearance.jsx'
import { slide } from '../canvas/placing.jsx'
import { doorAt } from './doors.jsx'

const CLICK_DISTANCE = 4 // pixels the mouse may move and still count as a click

// Where a dragged piece may go when the mouse asks for (x, z), or null when
// it cannot move at all. A piece that already stands in something (put there
// in the 2D plan, where it shows red) moves freely, so it can be pulled out.
// The plan's y is the 3D view's z.
const allowedMove = ({ piece, shapes, holder }, x, z) => {
  const from = { x: holder.position.x, y: holder.position.z }
  if (!piece || hitsAny({ ...piece, ...from }, shapes)) return { x, z }
  const at = slide(piece, shapes, from, { x, y: z })
  return at.x === from.x && at.y === from.y ? null : { x: at.x, z: at.y }
}

// Starts listening to the mouse and returns a function that stops it.
// getRoom returns the room group being shown, which changes on every rebuild.
const startSelecting = ({ camera, canvas, getRoom, render }) => {
  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  // the floor as an endless flat surface, for working out where a drag is
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const floorPoint = new THREE.Vector3()

  let press = null // where the mouse went down on empty space
  let drag = null // the piece being moved: { holder, dx, dz, moved }

  // Point the ray from the camera through the mouse. The ray wants the mouse
  // position from -1 to 1 across the canvas, with up being positive.
  const aim = (e) => {
    const box = canvas.getBoundingClientRect()
    pointer.set(
      ((e.clientX - box.left) / box.width) * 2 - 1,
      -((e.clientY - box.top) / box.height) * 2 + 1
    )
    raycaster.setFromCamera(pointer, camera)
  }

  // The piece under the mouse, or null. A hit is usually a small mesh deep
  // inside a model, so the search climbs up to the holder that carries the
  // piece's id (set in buildFurniture).
  const findPiece = () => {
    const room = getRoom()
    if (!room) return null
    // (what hangs on a lowered wall cannot be seen, so it cannot be picked)
    const holders = room.children.filter((child) => child.userData.pieceId && child.visible)
    // only meshes count, not the lines of the selection box
    const hit = raycaster.intersectObjects(holders, true).find((h) => h.object.isMesh)
    let object = hit?.object
    while (object && !object.userData.pieceId) object = object.parent
    return object || null
  }

  const onPointerDown = (e) => {
    // left button only, and not in walk mode where the keyboard is in charge
    const { cameraMode, placingItem } = useEditorStore.getState()
    if (e.button !== 0 || cameraMode === 'walk') return
    if (placingItem) return // the click puts a new piece down, see placeControls
    aim(e)
    const holder = findPiece()
    const door = doorAt(raycaster, getRoom())

    // (furniture that is seen through an open doorway can still be picked)
    if (!holder || door?.leaf) {
      // a door or empty space: let OrbitControls turn the camera, and
      // remember the spot in case this turns out to be a click
      press = { x: e.clientX, y: e.clientY, doorId: door?.id ?? null }
      return
    }

    // A piece: this press is ours. stopPropagation keeps OrbitControls from
    // also seeing it, so the camera stays still while the piece moves.
    e.stopPropagation()
    useEditorStore.getState().setSelectedId(holder.userData.pieceId)

    // dx and dz remember where on the piece it was grabbed, so it does not
    // jump to put its centre under the mouse
    raycaster.ray.intersectPlane(floor, floorPoint)
    // the piece's size and turn, and the walls and other pieces it must keep
    // out of (the same test that makes a piece red in 2D)
    const { furniture, walls } = useRoomStore.getState()
    const piece = furniture.find((p) => p.id === holder.userData.pieceId)
    drag = {
      holder,
      dx: holder.position.x - floorPoint.x,
      dz: holder.position.z - floorPoint.z,
      moved: false,
      piece,
      shapes: piece ? obstacles(piece, wallBands(walls), furniture) : [],
    }
    canvas.style.cursor = 'grabbing'
  }

  const onPointerMove = (e) => {
    aim(e)

    if (drag) {
      if (!raycaster.ray.intersectPlane(floor, floorPoint)) return // pointing at the sky
      const at = allowedMove(drag, floorPoint.x + drag.dx, floorPoint.z + drag.dz)
      if (!at) return // every way forward is into a wall: stay put
      drag.holder.position.x = at.x
      drag.holder.position.z = at.z
      drag.moved = true
      render()
      return
    }

    // no button held: show a hand over furniture, so it is clear it can be picked up
    if (e.buttons === 0 && e.target === canvas) {
      const { cameraMode, placingItem } = useEditorStore.getState()
      const overPiece = !placingItem && cameraMode !== 'walk' && findPiece()
      canvas.style.cursor = placingItem ? 'crosshair' : overPiece ? 'grab' : ''
    }
  }

  const onPointerUp = (e) => {
    if (drag) {
      // now the move goes to the store: checkpoint() first, so undo puts
      // the piece back where the drag started
      if (drag.moved) {
        const { checkpoint, moveFurniture } = useRoomStore.getState()
        checkpoint()
        moveFurniture(drag.holder.userData.pieceId, drag.holder.position.x, drag.holder.position.z)
      }
      drag = null
      canvas.style.cursor = 'grab'
    } else if (press) {
      // the mouse hardly moved, so it was a click on a door or empty space, not a camera turn
      const distance = Math.hypot(e.clientX - press.x, e.clientY - press.y)
      if (distance < CLICK_DISTANCE) useEditorStore.getState().setSelectedId(press.doorId)
    }
    press = null
  }

  // The press is listened to on the canvas's parent, in the capture phase,
  // so this code sees it before OrbitControls (which listens on the canvas)
  // and can stop it. Moves and releases are listened to on the window, so a
  // drag carries on even when the mouse leaves the canvas.
  const parent = canvas.parentElement
  parent.addEventListener('pointerdown', onPointerDown, { capture: true })
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)

  return () => {
    parent.removeEventListener('pointerdown', onPointerDown, { capture: true })
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
  }
}

export default startSelecting
