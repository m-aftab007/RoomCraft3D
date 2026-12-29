// Walk mode: a first-person view of the room.
//
// The camera is put at eye height and moved with the keyboard, the way a
// person would walk through the room:
//   Up, Down     (or W, S)  walk forward and back
//   Left, Right  (or A, D)  turn
//   hold the left mouse button and move the mouse to look around:
//   up and down to look at the ceiling or the floor, left and right to turn
//   click a door, or E next to one: open or close it
// Walls and closed doors stop you, doorways let you through.

import * as THREE from 'three'
import useRoomStore from '../store/useRoomStore.jsx'
import { doorInReach, isInsideWall, standsIn } from '../canvas/geometry.jsx'
import startSpot from '../canvas/startSpot.jsx'
import { doorAt } from './doors.jsx'

const EYE_HEIGHT = 1.6 // metres above the floor
const WALK_SPEED = 2 // metres per second
const TURN_SPEED = 1.8 // radians per second, about 100 degrees
const BODY = 0.2 // how close to a wall a person can get, in metres
const FIELD_OF_VIEW = 70 // wider than the orbit camera, closer to what an eye sees
const LOOK_SPEED = 0.004 // radians per pixel of mouse movement
const CLICK_DISTANCE = 5 // pixels the mouse may move and still count as a click
const ARM = 2.5 // metres from a door at which E still reaches it
// how far up or down you can look: 80 degrees, short of straight up, where
// the view would flip over
const MAX_PITCH = (80 * Math.PI) / 180

// Starts walk mode and returns a function that stops it.
// canvas is the 3D view's canvas, where the mouse is listened to. getRoom
// returns the room group being shown, which changes on every rebuild.
const startWalking = (camera, canvas, render, getRoom) => {
  // the keys that are held down right now
  const keys = new Set()
  const held = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0)

  // The direction the person faces, as an angle (turning left and right),
  // and how far the head is tilted (pitch: up is positive). Walking always
  // follows `angle` only, so looking at the floor does not walk you into it.
  // They start at the door, looking into the room, with the head a little down.
  const start = startSpot(useRoomStore.getState())
  let angle = start.angle
  let pitch = -0.08
  // the mouse position while the left button is held, null otherwise
  let drag = null
  let last = performance.now()
  let frame
  let shown = '' // where the camera stood in the last picture

  camera.position.set(start.x, EYE_HEIGHT, start.y)
  camera.fov = FIELD_OF_VIEW
  camera.updateProjectionMatrix()
  // turn first (around y), then tilt (around x), so tilting never leans the
  // view sideways
  camera.rotation.order = 'YXZ'

  const here = () => ({ x: camera.position.x, y: camera.position.z })

  // opens or closes a door, but does not close it on whoever stands in it
  const swing = (doorId) => {
    const { walls, openings, toggleDoor } = useRoomStore.getState()
    const door = openings.find((o) => o.id === doorId)
    if (door && (door.closed || !standsIn(here(), walls, door))) toggleDoor(doorId)
  }
  const raycaster = new THREE.Raycaster()
  const doorUnder = (e) => {
    const box = canvas.getBoundingClientRect()
    raycaster.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera)
    return doorAt(raycaster, getRoom())?.id
  }

  const onKeyDown = (e) => {
    // leave the keys alone while the project name is being typed
    if (e.target.tagName === 'INPUT') return
    if (e.key.toLowerCase() === 'e' && !e.repeat && !e.ctrlKey && !e.metaKey && e.target.tagName !== 'TEXTAREA') {
      const { walls, openings } = useRoomStore.getState()
      swing(doorInReach(here(), walls, openings, ARM)?.id)
    }
    // stop the arrow keys from scrolling the page
    if (e.key.startsWith('Arrow')) e.preventDefault()
    keys.add(e.key)
  }
  const onKeyUp = (e) => keys.delete(e.key)

  // Mouse look. Pointer capture keeps the moves coming to the canvas even
  // when the mouse leaves it during the drag.
  const onPointerDown = (e) => {
    if (e.button !== 0) return
    drag = { x: e.clientX, y: e.clientY, moved: 0 }
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor = 'grabbing'
  }
  const onPointerMove = (e) => {
    if (!drag) {
      // a hand over a door shows that it can be clicked
      if (e.buttons === 0) canvas.style.cursor = doorUnder(e) ? 'pointer' : ''
      return
    }
    const dx = e.clientX - drag.x
    const dy = e.clientY - drag.y
    drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.hypot(dx, dy) }
    // mouse right turns right, mouse up looks up
    angle -= dx * LOOK_SPEED
    pitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, pitch - dy * LOOK_SPEED))
  }
  const onPointerUp = (e) => {
    const clicked = e.type === 'pointerup' && drag?.moved < CLICK_DISTANCE
    drag = null
    canvas.style.cursor = ''
    if (clicked) swing(doorUnder(e))
  }

  // Runs once for every frame the screen shows, about 60 times a second.
  const step = (now) => {
    // dt is the time since the last frame. Multiplying speeds by it makes
    // the walk equally fast on a slow and on a fast computer.
    const dt = Math.min((now - last) / 1000, 0.1)
    last = now

    const turn = held('ArrowLeft', 'a') - held('ArrowRight', 'd')
    const walk = held('ArrowUp', 'w') - held('ArrowDown', 's')
    angle += turn * TURN_SPEED * dt

    // one step in the direction faced. The plan's y is the scene's z.
    const distance = walk * WALK_SPEED * dt
    const stands = here()
    const next = { x: stands.x - Math.sin(angle) * distance, y: stands.y - Math.cos(angle) * distance }

    // Take the step unless it would end inside a wall. If we are somehow
    // already inside one (the room's middle can be a wall), let us walk out.
    const { walls, openings } = useRoomStore.getState()
    const blocked = isInsideWall(next, walls, openings, BODY)
    if (!blocked || isInsideWall(stands, walls, openings, BODY)) {
      camera.position.x = next.x
      camera.position.z = next.y
    }

    camera.rotation.set(pitch, angle, 0)
    // standing still needs no new picture, and gives the 3D view time to
    // finish the one it has (fineRender.jsx)
    const pose = [camera.position.x, camera.position.z, pitch, angle].join()
    if (pose !== shown) {
      shown = pose
      render()
    }
    frame = requestAnimationFrame(step)
  }

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('pointercancel', onPointerUp)
  frame = requestAnimationFrame(step)

  return () => {
    cancelAnimationFrame(frame)
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    canvas.removeEventListener('pointerdown', onPointerDown)
    canvas.removeEventListener('pointermove', onPointerMove)
    canvas.removeEventListener('pointerup', onPointerUp)
    canvas.removeEventListener('pointercancel', onPointerUp)
    canvas.style.cursor = ''
    // back to the default order for the orbit camera
    camera.rotation.order = 'XYZ'
  }
}

export default startWalking
