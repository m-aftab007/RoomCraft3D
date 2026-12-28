// Putting new furniture into the 3D view.
//
//   drag a card from the sidebar into the room and let go, or
//   click a card, then click in the room (Esc or a right click stops)
//
// Until then the real piece already stands where it would go, with the box of
// a selected piece around it. It keeps out of walls and other furniture, and
// what hangs on a wall goes to the nearest wall that can be seen. Where there
// is no room the box is red and nothing is added.
//
// Dragging is seen by react-dnd (Scene3D.jsx), which calls show, drop and
// hide. Clicking is listened to here.

import * as THREE from 'three'
import useRoomStore, { pieceFrom } from '../store/useRoomStore.jsx'
import useEditorStore from '../store/useEditorStore.jsx'
import { getBounds } from '../canvas/geometry.jsx'
import { obstacles } from '../canvas/clearance.jsx'
import { beforeWall, freeSpot, wallSpot } from '../canvas/placing.jsx'
import { wallBands } from '../canvas/wallSides.jsx'
import toast from '../lib/toast.jsx'
import buildFurniture, { hangsOnWall } from './buildFurniture.jsx'
import { disposeRoom } from './buildRoom.jsx'
import showSelection from './selectionBox.jsx'

const CLICK_DISTANCE = 4 // pixels the mouse may move and still count as a click
const GARDEN = 5 // metres around the house where furniture can still be put

// getRoom returns the room being shown. onPlaced is called with the id of a
// piece that was added.
const startPlacing = ({ scene, camera, canvas, getRoom, render, onPlaced }) => {
  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  let ghost = null // the piece that is not in the room yet: { item, piece, group, spot }
  let press = null // where the mouse went down

  // The walls as they stand now. One that is lowered, because it is in front
  // of the room, does not count: the mouse points at the floor behind it.
  // (A window does, or the piece would go out through the glass.)
  const standingWalls = () => {
    const walls = []
    for (const part of getRoom()?.children || []) {
      if (part.userData.pieceId) continue // a picture on the wall
      part.traverse((object) => {
        if (object.userData.wallBlock && object.isMesh && object.visible && object.scale.y > 0.95) walls.push(object)
      })
    }
    return walls
  }

  // The place in the plan the mouse points at, or null for the sky. It is on
  // the floor, or at the height the piece hangs, or in front of a wall that is
  // in the way.
  const pointAt = (x, y, height, standing) => {
    const box = canvas.getBoundingClientRect()
    pointer.set(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2)
    raycaster.setFromCamera(pointer, camera)
    const level = raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), new THREE.Vector3())
    const wall = raycaster.intersectObjects(standing, false)[0]
    const from = raycaster.ray.origin
    const { walls, furniture } = useRoomStore.getState()
    if (wall && (!level || wall.distance < from.distanceTo(level))) {
      const { wallId } = wall.object.userData.wallBlock
      return beforeWall({ x: wall.point.x, y: wall.point.z }, walls.find(({ id }) => id === wallId), walls, { x: from.x, y: from.z })
    }
    if (!level) return null
    const { minX, maxX, minY, maxY } = getBounds({ walls, furniture })
    const near = level.x > minX - GARDEN && level.x < maxX + GARDEN && level.z > minY - GARDEN && level.z < maxY + GARDEN
    return near ? { x: level.x, y: level.z } : null
  }

  // where the piece goes when the mouse is there: { x, y, rotation, blocked }
  const spotFor = (piece, x, y) => {
    const { walls, furniture } = useRoomStore.getState()
    const standing = standingWalls()
    const hangs = hangsOnWall(piece)
    const point = pointAt(x, y, hangs ? 0 : piece.lift || 0, standing)
    if (!point) return null
    if (hangs) {
      const seen = new Set(standing.map((block) => block.userData.wallBlock.wallId))
      const visible = walls.filter((wall) => seen.has(wall.id))
      const spot = wallSpot(piece, visible.length ? visible : walls, point, walls)
      if (spot) return spot
    }
    const free = freeSpot(piece, obstacles(piece, wallBands(walls), furniture), point, walls)
    return { ...(free || point), rotation: 0, blocked: !free }
  }

  const remove = () => {
    if (!ghost) return
    scene.remove(ghost.group)
    disposeRoom(ghost.group)
    ghost = null
  }

  const hide = () => {
    if (!ghost) return
    remove()
    render()
  }

  // shows the piece where it would go for a mouse position on the screen
  const show = (item, x, y) => {
    if (ghost && ghost.item === item && ghost.x === x && ghost.y === y) return
    const piece = ghost?.item === item ? ghost.piece : pieceFrom(item, 0, 0)
    const spot = spotFor(piece, x, y)
    if (!spot) return hide()
    if (ghost?.item !== item) {
      remove()
      const group = new THREE.Group()
      group.add(buildFurniture(piece, group, [], render))
      showSelection(group, piece.id)
      scene.add(group)
      ghost = { item, piece, group }
    }
    Object.assign(ghost, { x, y })
    const holder = ghost.group.children[0]
    holder.position.x = spot.x
    holder.position.z = spot.y
    holder.rotation.y = (-spot.rotation * Math.PI) / 180
    ghost.group.userData.selectionBox.material.color.set(spot.blocked ? '#ef4444' : '#ebb14f')
    render()
  }

  // Adds the piece there and selects it, so R turns it straight away
  const drop = (item, x, y) => {
    const spot = spotFor(pieceFrom(item, 0, 0), x, y)
    if (!spot || spot.blocked) {
      hide()
      if (spot) toast.add({ type: 'error', title: 'No free space there', description: `${item.name} would stand in something else. Try another place.` })
      return
    }
    remove() // the real one takes its place in the next picture
    const id = useRoomStore.getState().addFurniture(item, spot.x, spot.y, spot.rotation)
    onPlaced(id)
    const { setTool, setSelectedId } = useEditorStore.getState()
    setTool('select')
    setSelectedId(id)
  }

  const onDown = (e) => {
    press = { x: e.clientX, y: e.clientY, button: e.button }
  }
  const onMove = (e) => {
    const { placingItem } = useEditorStore.getState()
    if (!placingItem || e.buttons !== 0) return // a held button turns the camera
    if (e.target === canvas) show(placingItem, e.clientX, e.clientY)
    else hide()
  }
  const onUp = (e) => {
    const { placingItem, cancel } = useEditorStore.getState()
    const clicked = press && Math.hypot(e.clientX - press.x, e.clientY - press.y) < CLICK_DISTANCE
    const { button } = press || {}
    press = null
    if (!placingItem || !clicked) return
    if (button === 0) drop(placingItem, e.clientX, e.clientY)
    else if (button === 2) cancel()
  }
  // Esc and the right button put the piece in hand down
  const stopListening = useEditorStore.subscribe((now, before) => {
    if (before.placingItem && !now.placingItem) hide()
  })

  const parent = canvas.parentElement
  parent.addEventListener('pointerdown', onDown, { capture: true })
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)

  const stop = () => {
    stopListening()
    parent.removeEventListener('pointerdown', onDown, { capture: true })
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
    remove()
  }
  return { show, hide, drop, stop }
}

export default startPlacing
