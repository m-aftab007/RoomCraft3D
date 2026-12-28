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
import dispose from './dispose.jsx'
import createFine, { QUICK_ONLY } from './fineRender.jsx'
import addOutdoors from './outdoors.jsx'
import aimPhotoCamera from './photoCamera.jsx'
import showSelection from './selectionBox.jsx'
import { addLighting, aimSun, measure } from './stage.jsx'

// how long things take, in ms
const GROW = 900 // the walls, out of the ground
const LAND = 560 // one piece, from the air to the floor
const FLY = 850 // one piece, to its new place
const LEAVE = 260 // one piece, until it is gone
const SWING = 1900 // the camera, to its place in front of a new room
const REST = 240 // without a change, before the soft light is worked out

const VIEW = { elevation: 46, turn: 28, fill: 0.9 } // see photoCamera.jsx

const easeOut = (t) => 1 - (1 - t) ** 3
const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
// a little too large, then back
const pop = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2

const pieces = (room) => (room ? room.children.filter((child) => child.userData.pieceId) : [])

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
  const down = new Map() // see cutaway.jsx
  const moves = new Set() // what is on its way: { start, length, step, done }

  // ---------- drawing, only while something moves ----------

  let frame = 0
  let rest = 0
  let last = 0
  const draw = (now) => {
    frame = 0
    for (const move of moves) {
      const t = Math.min(1, Math.max(0, (now - move.start) / move.length))
      move.step(t)
      if (t < 1) continue
      moves.delete(move)
      move.done?.()
    }
    const turning = controls.update()
    let gliding = false
    if (room) {
      const step = calm || down.size === 0 ? 1 : Math.min(now - last, 34) / 280
      gliding = moveWalls(down, design.walls, nearWalls(camera, design.walls), step)
      lowerWalls(room, down, grown)
    }
    last = now
    renderer.render(scene, camera)
    if (moves.size || turning || gliding) wake()
    else rest = setTimeout(fine.start, REST)
  }
  const wake = () => {
    fine.stop()
    clearTimeout(rest)
    if (!frame) frame = requestAnimationFrame(draw)
  }
  const move = (length, step, { delay = 0, done } = {}) => {
    if (calm) {
      step(1)
      done?.()
      return null
    }
    step(0)
    const one = { start: performance.now() + delay, length, step, done }
    moves.add(one)
    return one
  }

  // ---------- the camera ----------

  let swing = null
  const goHome = (from) => {
    const home = camera.clone()
    const target = aimPhotoCamera(home, null, design, VIEW)
    target.y = Math.max(target.y, 0)
    const arm = new THREE.Spherical().setFromVector3(home.position.clone().sub(target))
    if (swing) moves.delete(swing)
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
    swing = move(start ? 900 : SWING, place, { done: () => (swing = null) })
    controls.minDistance = arm.radius * 0.18
    moved = false
  }
  controls.addEventListener('start', () => {
    moved = true
    if (swing) moves.delete(swing)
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

  // ---------- the furniture ----------

  // Falls to the floor and gives way a little when it hits it. What hangs or
  // lies flat grows in its place instead.
  const land = (holder, delay) => {
    const { height, lift = 0 } = holder.userData.piece
    const home = holder.position.y
    const hangs = height < 0.06 || holder.userData.wallBlock || lift > 1
    move(
      LAND,
      (t) => {
        if (hangs) return holder.scale.setScalar(Math.max(0.001, pop(t)))
        const fall = Math.min(1, t / 0.72)
        const hit = Math.max(0, (t - 0.72) / 0.28)
        holder.position.y = home + (1 - fall * fall) * 1.3
        const size = t === 0 ? 0.001 : Math.min(1, 0.6 + fall * 0.55)
        holder.scale.set(size, size * (1 - Math.sin(hit * Math.PI) * 0.06), size)
      },
      { delay },
    )
  }

  const fly = (holder, from) => {
    const to = holder.position.clone()
    const turn = holder.rotation.y
    const far = Math.hypot(to.x - from.position.x, to.z - from.position.z)
    // the short way round
    const by = Math.atan2(Math.sin(turn - from.turn), Math.cos(turn - from.turn))
    if (far < 0.01 && Math.abs(by) < 0.02 && Math.abs(to.y - from.position.y) < 0.01) return
    const arc = holder.userData.wallBlock || holder.userData.piece.height < 0.06 ? 0 : Math.min(0.8, far * 0.3)
    move(
      FLY,
      (t) => {
        const e = easeInOut(t)
        holder.position.lerpVectors(from.position, to, e)
        holder.position.y += Math.sin(Math.PI * e) * arc
        holder.rotation.y = turn - by * (1 - e)
      },
      { delay: Math.min(260, far * 60) },
    )
  }

  const leave = (holder) => {
    scene.add(holder)
    const size = holder.scale.x
    move(LEAVE, (t) => holder.scale.setScalar(Math.max(0.001, size * (1 - easeOut(t)))), {
      done: () => {
        scene.remove(holder)
        dispose(holder)
      },
    })
  }

  // from the floor up, the large pieces first, what stands on them last
  const inOrder = (holders) =>
    [...holders].sort((a, b) => {
      const [one, two] = [a.userData.piece, b.userData.piece]
      return (one.lift || 0) - (two.lift || 0) || (one.height < 0.06 ? 0 : 1) - (two.height < 0.06 ? 0 : 1) || two.width * two.depth - one.width * one.depth
    })

  // Shows another design. The same walls stay, everything else moves.
  const show = (next) => {
    const newRoom = !design || next.walls !== design.walls || next.openings !== design.openings
    const old = room
    const stood = new Map(pieces(old).map((holder) => [holder.userData.pieceId, holder]))
    // moves that are under way go on from where their piece is now
    moves.clear()
    swing = null
    grown = 1

    design = next
    room = buildRoom(next, wake)
    scene.add(room)
    aimSun(lights, measure(next))
    outdoors.fit(measure(next), getBounds(next))

    if (newRoom) {
      down.clear()
      for (const [i, holder] of inOrder(pieces(room)).entries()) land(holder, GROW * 0.75 + Math.min(i * 85, 1500))
      move(GROW, (t) => (grown = Math.max(0.001, easeOut(t))))
      goHome(false)
    } else {
      let fresh = 0
      for (const holder of inOrder(pieces(room))) {
        const before = stood.get(holder.userData.pieceId)
        if (before) fly(holder, { position: before.position.clone(), turn: before.rotation.y })
        else land(holder, 200 + fresh++ * 90)
      }
      const here = new Set(pieces(room).map((holder) => holder.userData.pieceId))
      for (const [id, holder] of stood) if (!here.has(id)) leave(holder)
      if (moved) goHome(true)
    }
    if (old) {
      scene.remove(old)
      disposeRoom(old)
    }
    showSelection(room, picked)
    wake()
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
    const hit = ray.intersectObjects(pieces(room), true).find(({ object }) => object.isMesh && object.visible)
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
