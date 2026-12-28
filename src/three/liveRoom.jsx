// A room that can be watched while it changes.
//
// The editor's 3D view (Scene3D) belongs to the editor: it reads the room
// store, and furniture can be dragged in it. This one only shows the design it
// is given, for the Room Designer. When the next design comes in, nothing
// jumps: a new room grows out of the ground, its furniture lands one piece
// after another, and a piece that only gets another place flies there. So the
// eye can follow what the planner did.

import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { getBounds } from '../canvas/geometry.jsx'
import buildRoom, { disposeRoom } from './buildRoom.jsx'
import lowerWalls, { moveWalls, nearWalls } from './cutaway.jsx'
import createFine, { QUICK_ONLY } from './fineRender.jsx'
import { piecesOf } from './landPiece.jsx'
import createMoves, { easeInOut, easeOut } from './moves.jsx'
import addOutdoors from './outdoors.jsx'
import aimPhotoCamera from './photoCamera.jsx'
import showSelection from './selectionBox.jsx'
import { addLighting, aimSun, measure } from './stage.jsx'

// how long things take, in ms
const GROW = 900 // the walls, out of the ground (the furniture: see moves.jsx)
const SWING = 1900 // the camera, to its place in front of a new room
const REST = 240 // without a change, before the soft light is worked out

const VIEW = { elevation: 46, turn: 28, fill: 0.9 } // see photoCamera.jsx

// box is the element the canvas is put in. onPick is called with the id of
// the piece that was clicked, or null for a click beside every piece.
const createLiveRoom = (box, { onPick } = {}) => {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const canvas = renderer.domElement
  box.appendChild(canvas)

  const scene = new THREE.Scene()
  const lights = addLighting(scene, renderer)
  const outdoors = addOutdoors(scene, renderer)
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 1000)
  camera.layers.enable(QUICK_ONLY)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.maxPolarAngle = Math.PI / 2 - 0.05
  controls.maxDistance = 90
  const fine = createFine({ renderer, scene, camera, lights })

  let design = null
  let room = null
  let picked = null
  let grown = 1 // how far the walls have come out of the ground
  let moved = false // has the user turned the room? Then the view is left alone
  let ready = false // nothing is drawn before the graphics card is ready for it
  let gone = false
  const down = new Map() // see cutaway.jsx
  const moves = createMoves(scene) // what is on its way

  // ---------- drawing, only while something moves ----------

  let frame = 0
  let rest = 0
  let last = 0
  const draw = (now) => {
    frame = 0
    const busy = moves.run(now)
    const turning = controls.update()
    let gliding = false
    if (room) {
      const step = calm || down.size === 0 ? 1 : Math.min(now - last, 34) / 280
      gliding = moveWalls(down, design.walls, nearWalls(camera, design.walls), step)
      lowerWalls(room, down, grown)
    }
    last = now
    renderer.render(scene, camera)
    if (busy || turning || gliding) wake()
    else rest = setTimeout(fine.start, REST)
  }
  const wake = () => {
    if (!ready) return
    fine.stop()
    clearTimeout(rest)
    if (!frame) frame = requestAnimationFrame(draw)
  }

  // ---------- the camera ----------

  let swing = null
  const goHome = (from) => {
    const home = camera.clone()
    const target = aimPhotoCamera(home, null, design, VIEW)
    target.y = Math.max(target.y, 0)
    const arm = new THREE.Spherical().setFromVector3(home.position.clone().sub(target))
    if (swing) moves.stop(swing)
    const start = from && { target: controls.target.clone(), arm: new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)) }
    const place = (t) => {
      const e = easeInOut(t)
      const now = arm.clone()
      if (start) {
        controls.target.lerpVectors(start.target, target, e)
        now.radius = start.arm.radius + (arm.radius - start.arm.radius) * e
        now.phi = start.arm.phi + (arm.phi - start.arm.phi) * e
        now.theta = start.arm.theta + (arm.theta - start.arm.theta) * e
      } else {
        // a new room is walked up to: from the side and further away
        const left = 1 - easeOut(t)
        controls.target.copy(target)
        now.theta += left * 0.75
        now.phi += left * 0.16
        now.radius *= 1 + left * 0.35
      }
      camera.position.setFromSpherical(now).add(controls.target)
      camera.lookAt(controls.target)
    }
    swing = moves.start(start ? 900 : SWING, place, { done: () => (swing = null) })
    controls.minDistance = arm.radius * 0.18
    moved = false
  }
  controls.addEventListener('start', () => {
    moved = true
    if (swing) moves.stop(swing)
    swing = null
    wake()
  })
  controls.addEventListener('change', wake)

  const observer = new ResizeObserver(() => {
    const [width, height] = [box.clientWidth, box.clientHeight]
    if (!width || !height) return
    renderer.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    if (design && !moved && !swing) {
      const target = aimPhotoCamera(camera, null, design, VIEW)
      controls.target.copy(target)
    }
    wake()
  })
  observer.observe(box)

  // Shows another design. The same walls stay, everything else moves.
  const show = (next) => {
    const newRoom = !design || next.walls !== design.walls || next.openings !== design.openings
    const old = room
    design = next
    room = buildRoom(next, wake)
    scene.add(room)
    aimSun(lights, measure(next))
    outdoors.fit(measure(next), getBounds(next))

    swing = null
    grown = 1
    if (newRoom) {
      moves.clear()
      down.clear()
      moves.arrive(room, { delay: GROW * 0.75 })
      moves.start(GROW, (t) => (grown = Math.max(0.001, easeOut(t))))
      goHome(false)
    } else {
      moves.follow(old, room)
      if (moved) goHome(true)
    }
    if (old) {
      scene.remove(old)
      disposeRoom(old)
    }
    showSelection(room, picked)
    if (ready) return wake()
    fine.getReady().then(() => {
      ready = !gone
      wake()
    })
  }

  const select = (id) => {
    picked = id
    if (!room) return
    showSelection(room, id)
    wake()
  }

  // ---------- clicking a piece ----------

  const ray = new THREE.Raycaster()
  const pieceAt = (e) => {
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((e.clientY - rect.top) / rect.height) * 2), camera)
    const hit = ray.intersectObjects(piecesOf(room), true).find(({ object }) => object.isMesh && object.visible)
    let holder = hit?.object
    while (holder && !holder.userData.pieceId) holder = holder.parent
    return holder?.userData.pieceId || null
  }
  let press = null
  const onDown = (e) => (press = { x: e.clientX, y: e.clientY })
  const onUp = (e) => {
    const still = press && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 5
    press = null
    if (still && room) onPick?.(pieceAt(e))
  }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointerup', onUp)

  return {
    show,
    select,
    // back to the first view of the room
    home: () => design && (goHome(true), wake()),
    dispose: () => {
      gone = true
      ready = false
      cancelAnimationFrame(frame)
      clearTimeout(rest)
      moves.clear()
      fine.dispose()
      observer.disconnect()
      controls.dispose()
      if (room) disposeRoom(room)
      outdoors.remove()
      scene.environment.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}

export default createLiveRoom
