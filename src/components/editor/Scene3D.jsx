// The 3D view of the room.
//
// It reads the same walls, openings and furniture from the room store as the
// 2D plan does. The two views never talk to each other: whatever is drawn in
// 2D lands in the store, and this component rebuilds the 3D room from the
// store. That is the sync between the views.
//
// The work is split in seven effects:
//   1. set up Three.js once (renderer, camera, lights, mouse controls, and
//      the grass and sky around the house, see three/outdoors.jsx)
//   2. rebuild the room and its wall labels when walls, openings or furniture change
//   3. repaint walls and floor when their colour or finish changes
//   4. switch between the orbit camera and walk mode
//   5. draw the box around the selected piece
//   6. show or hide the wall measurements, raise or lower the near walls
//   7. keep the room in the part that no panel covers
//
// The view opens where the plan was, from straight above, and comes down
// while the walls grow: so the plan itself seems to turn into the room. Later
// a piece that gets another place flies there (moves.jsx).
//
// Furniture can be dragged here from the sidebar, like onto the plan. The
// piece already shows in the room while it is dragged (three/placeControls.jsx).
//
// Every picture is drawn quickly first. When nothing has changed for a
// moment, fineRender.jsx works it out again with soft, realistic light.

import { useEffect, useRef } from 'react'
import { useDrop } from 'react-dnd'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js'
import useRoomStore from '../../store/useRoomStore.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import { PIXELS_PER_METRE, getBounds } from '../../canvas/geometry.jsx'
import { closeRoom } from '../../three/ceiling.jsx'
import startWalking from '../../three/walkControls.jsx'
import startSelecting from '../../three/selectControls.jsx'
import startPlacing from '../../three/placeControls.jsx'
import showSelection from '../../three/selectionBox.jsx'
import buildRoom, { disposeRoom, wallTop } from '../../three/buildRoom.jsx'
import buildLabels, { createLabelGroup, placeLabels } from '../../three/buildLabels.jsx'
import { measure, addLighting, aimSun, placeCamera } from '../../three/stage.jsx'
import { WALL_HEIGHT } from '../../three/buildWalls.jsx'
import addOutdoors from '../../three/outdoors.jsx'
import lowerWalls, { moveWalls, nearWalls } from '../../three/cutaway.jsx'
import createFine, { QUICK_ONLY } from '../../three/fineRender.jsx'
import createMoves, { easeInOut } from '../../three/moves.jsx'
import { layFloor } from '../../three/floors.jsx'

const REST = 220 // ms without a change before the fine picture is started
const GLIDE = 280 // ms a wall takes to go down or up
const COME_DOWN = 1050 // ms from the plan to the room
const INDOORS = { ambient: 1, sky: 2.7 } // the light in walk mode, where the ceiling keeps the sun out
const FADE = 260 // ms until the 3D picture has covered the plan
const nothing = new Set()

// onDrawn is called with true when the room covers what is behind it, and
// with false when the view is closed
const Scene3D = ({ onDrawn }) => {
  const boxRef = useRef(null)
  // the Three.js objects that both effects need. A ref, not state, because
  // changing them must not make React render again.
  const three = useRef(null)

  const walls = useRoomStore((state) => state.walls)
  const openings = useRoomStore((state) => state.openings)
  const furniture = useRoomStore((state) => state.furniture)
  const cameraMode = useEditorStore((state) => state.cameraMode)
  const wallColor = useRoomStore((state) => state.wallColor)
  const floorColor = useRoomStore((state) => state.floorColor)
  const floorStyle = useRoomStore((state) => state.floorStyle)
  const selectedId = useEditorStore((state) => state.selectedId)
  const showMeasurements = useEditorStore((state) => state.showMeasurements)
  const seeInside = useEditorStore((state) => state.seeInside)
  const covered = useEditorStore((state) => state.covered)

  // 1. set up, once
  useEffect(() => {
    const box = boxRef.current

    const scene = new THREE.Scene()

    // alpha lets the canvas be see-through where there is no background,
    // so the editor's backdrop shows around the room
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    // more than twice the pixels cannot be told apart, but takes much longer
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    // Tone mapping squeezes bright light into the range a screen can show,
    // the way a camera does. Without it, light walls under a strong sun all
    // turn the same flat white and the rooms cannot be told apart.
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    // PCF shadow maps, which blur shadow edges a little so they are not jagged
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    box.appendChild(renderer.domElement)

    // A second renderer for the wall labels. It draws no pixels: it moves
    // HTML elements to where their points in the scene appear on screen. Its
    // layer lies over the canvas and lets the mouse through to it, so
    // clicking and dragging still reach the 3D view.
    const labelRenderer = new CSS2DRenderer()
    labelRenderer.domElement.className = 'pointer-events-none absolute inset-0'
    box.appendChild(labelRenderer.domElement)

    // lights, shared with the project card pictures (see three/stage.jsx)
    const lights = addLighting(scene, renderer)
    const OUTDOORS = { ambient: lights.ambient.intensity, sky: lights.sky.intensity }
    // grass, sky and haze around the house; effect 2 fits them to the room
    const outdoors = addOutdoors(scene, renderer)

    // start by looking at the room steeply from above and in front
    // it sees 1 km far, so the grass reaches the haze at the horizon
    const camera = new THREE.PerspectiveCamera(50, box.clientWidth / box.clientHeight || 1, 0.1, 1000)
    const target = placeCamera(camera, measure(useRoomStore.getState()))
    camera.layers.enable(QUICK_ONLY) // the quick stand-ins for soft light

    // OrbitControls: drag to turn around the room, wheel to zoom, right drag to move
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.copy(target)
    controls.maxPolarAngle = Math.PI / 2 - 0.05 // do not let the camera go under the floor
    controls.maxDistance = 150 // nor so far away that the house is lost in the haze
    controls.update()

    // the labels live in their own group, outside the room, see effect 2
    const labels = createLabelGroup()
    scene.add(labels)

    // The walls in front of the room are lowered while the camera goes round
    // it from outside. This moves them one step and returns true while they
    // are still on their way (see three/cutaway.jsx).
    const down = new Map() // how far down each wall is; kept when the room is rebuilt
    const atOnce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let lastMove = 0
    let grown = 1 // how far the walls have come out of the ground
    const moves = createMoves(scene)
    const comeDown = () => {
      const { pan, zoom, cameraMode, fitPending } = useEditorStore.getState()
      // before the plan has its place on the screen there is nothing to come down from
      if (cameraMode === 'walk' || fitPending) return
      // how high above the plan the camera has to be to see it at the same size
      const seen = box.clientHeight / (PIXELS_PER_METRE * zoom) / camera.zoom
      const high = Math.max(WALL_HEIGHT + 1.5, seen / 2 / Math.tan((camera.fov * Math.PI) / 360))
      const above = new THREE.Vector3(pan.x, 0, pan.y)
      const arm = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
      moves.start(COME_DOWN, (t) => {
        const e = easeInOut(t)
        const looksAt = above.clone().lerp(controls.target, e)
        // (exactly straight down there would be no "up" in the picture)
        camera.position.setFromSphericalCoords(high + (arm.radius - high) * e, Math.max(0.0005, arm.phi * e), arm.theta).add(looksAt)
        camera.lookAt(looksAt)
        grown = 0.02 + 0.98 * e
      })
    }
    const glide = () => {
      const { walls } = useRoomStore.getState()
      const { seeInside, cameraMode } = useEditorStore.getState()
      const near = seeInside && cameraMode === 'orbit' ? nearWalls(camera, walls) : nothing
      const now = performance.now()
      // the first picture shows them where they belong. After a pause the
      // time since the last picture is long, but the walls should not jump.
      const step = atOnce || down.size === 0 ? 1 : Math.min(now - lastMove, 34) / GLIDE
      lastMove = now
      const moving = moveWalls(down, walls, near, step)
      if (three.current?.room) lowerWalls(three.current.room, down, grown)
      // inside, the room has a ceiling and is lit like a room with one
      if (three.current?.room) closeRoom(three.current.room, cameraMode === 'walk', lights.sun)
      const light = cameraMode === 'walk' ? INDOORS : OUTDOORS
      lights.ambient.intensity = light.ambient
      lights.sky.intensity = light.sky
      // in walk mode labels above the walls would only be in the way
      labels.visible = useEditorStore.getState().showMeasurements && cameraMode === 'orbit' && grown === 1
      placeLabels(labels, down)
      return moving
    }

    // Nothing moves by itself in the scene, so there is no animation loop.
    // A new picture is only made when the camera moves or the room changes.
    // The labels are placed again with every picture, so they follow the camera.
    const fine = createFine({ renderer, scene, camera, lights })
    let nextFrame = 0
    let rest = 0
    let open = false // nothing is drawn before the graphics card is ready for it
    let closed = false
    const render = () => {
      if (!open) return
      fine.stop()
      clearTimeout(rest)
      cancelAnimationFrame(nextFrame)
      const busy = moves.run(performance.now())
      const moving = glide() || busy
      renderer.render(scene, camera)
      labelRenderer.render(scene, camera)
      if (moving) nextFrame = requestAnimationFrame(render)
      else rest = setTimeout(fine.start, REST)
    }
    controls.addEventListener('change', render)

    // Keeps the picture the same size as the space it is given. The room
    // stands in the middle of the part no panel covers, and is shown smaller
    // when that part is too narrow or too low for it.
    const frame = () => {
      const [width, height] = [box.clientWidth, box.clientHeight]
      if (!width || !height) return
      renderer.setSize(width, height)
      labelRenderer.setSize(width, height)
      const { right, bottom } = useEditorStore.getState().covered
      const top = bottom ? 60 : 0 // on a phone the camera buttons take the rest of the way
      camera.zoom = Math.min(1, Math.min(width - right, height - bottom - top) / Math.min(width, height))
      camera.setViewOffset(width, height, right / 2, (bottom - top) / 2, width, height)
    }
    frame()
    const observer = new ResizeObserver(() => {
      frame()
      render()
    })
    observer.observe(box)

    // a piece that is still on its way cannot be grabbed, so it arrives first
    box.addEventListener('pointerdown', moves.finish, { capture: true })

    // Shows the first picture, when the room is in the scene. The plan stays
    // where it is until then, and the view fades in over it.
    const show = async (onShown) => {
      await fine.getReady()
      if (closed) return
      open = true
      comeDown()
      render()
      box.animate({ opacity: [0, 1] }, FADE).onfinish = onShown
    }

    three.current = { scene, lights, outdoors, camera, controls, render, frame, moves, show, labels, canvas: renderer.domElement, room: null }

    // clicking and dragging furniture. getRoom is a function because the
    // room is replaced on every rebuild.
    const stopSelecting = startSelecting({
      camera,
      canvas: renderer.domElement,
      getRoom: () => three.current?.room,
      render,
    })
    const placing = startPlacing({
      scene,
      camera,
      canvas: renderer.domElement,
      getRoom: () => three.current?.room,
      render,
      onPlaced: (id) => (three.current.placed = id),
    })
    three.current.placing = placing

    // leaving the 3D view: give the graphics memory back
    return () => {
      closed = true
      clearTimeout(rest)
      cancelAnimationFrame(nextFrame)
      fine.dispose()
      box.removeEventListener('pointerdown', moves.finish, { capture: true })
      stopSelecting()
      placing.stop()
      observer.disconnect()
      controls.dispose()
      if (three.current.room) disposeRoom(three.current.room)
      outdoors.remove()
      scene.environment.dispose()
      renderer.dispose()
      renderer.domElement.remove()
      labelRenderer.domElement.remove() // takes all the label elements with it
      three.current = null
    }
  }, [])

  // 2. rebuild the room whenever the store changes
  useEffect(() => {
    const { scene, lights, outdoors, render } = three.current

    // Throw the old room away and build a new one. Rebuilding everything is
    // simpler than finding out what changed, and fast enough for one room.
    const old = three.current.room
    // The colours are read with getState() instead of from the hooks above.
    // That way a colour change does not rebuild the room (effect 3 below
    // handles it), but a rebuilt room still gets the current colours.
    // render is passed along so the picture is made again each time a
    // furniture model finishes loading.
    const { wallColor, floorColor, floorStyle } = useRoomStore.getState()
    const room = buildRoom({ walls, openings, furniture, wallColor, floorColor, floorStyle }, render)
    scene.add(room)
    three.current.room = room
    if (old) {
      three.current.moves.follow(old, room, three.current.placed)
      scene.remove(old)
      disposeRoom(old)
    }
    // the new room has no selection box yet, so give the selected piece its box again
    showSelection(room, useEditorStore.getState().selectedId)
    // A wall may have been moved or added, so the labels are made again too.
    // They are kept outside the room group, because the room is thrown away
    // on every rebuild and a label's HTML element only leaves the page when
    // the label itself is removed (see buildLabels).
    buildLabels(three.current.labels, walls)

    // the sun, the grass and the haze follow the room's new size, see three/stage.jsx
    aimSun(lights, measure({ walls, furniture }))
    outdoors.fit(measure({ walls, furniture }), getBounds({ walls, furniture }))

    if (old) render()
    else three.current.show(() => onDrawn(true))
  }, [walls, openings, furniture, onDrawn])

  // 3. new wall paint or another floor only changes the shared materials,
  //    which is instant, instead of building every wall and model again
  useEffect(() => {
    const { room, render } = three.current
    room.userData.wallMaterial.color.set(wallColor)
    room.userData.topMaterial.color.set(wallTop(wallColor))
    layFloor(room.userData.floorMaterial, { floorColor, floorStyle })
    render()
  }, [wallColor, floorColor, floorStyle])

  // 4. walk mode: hand the camera from the mouse to the keyboard, and back
  useEffect(() => {
    if (cameraMode !== 'walk') return
    const { camera, controls, canvas } = three.current

    // remember the orbit view, so leaving walk mode returns to it
    const orbitPosition = camera.position.clone()
    const orbitFov = camera.fov
    controls.enabled = false
    const stopWalking = startWalking(camera, canvas, three.current.render, () => three.current?.room)

    return () => {
      stopWalking()
      // the whole 3D view may be closing, then there is nothing to put back
      if (!three.current) return
      camera.position.copy(orbitPosition)
      camera.fov = orbitFov
      camera.updateProjectionMatrix()
      controls.enabled = true
      controls.update() // points the camera at the room again, and redraws
    }
  }, [cameraMode])

  // 5. a new selection moves the box, without rebuilding the room
  useEffect(() => {
    const { room, render } = three.current
    showSelection(room, selectedId)
    render()
  }, [selectedId])

  // 6. the measurements and "See inside" buttons, and walk mode: with every
  //    picture render raises and lowers the walls and shows the labels or not
  useEffect(() => three.current.render(), [showMeasurements, cameraMode, seeInside])

  // 7. a panel was opened or closed beside the room
  useEffect(() => {
    three.current.frame()
    three.current.render()
  }, [covered])

  useEffect(() => () => onDrawn(false), [onDrawn])

  // furniture dragged from the sidebar, see PlanCanvas for the same in 2D
  const [{ isOver }, drop] = useDrop({
    accept: 'furniture',
    collect: (monitor) => ({ isOver: monitor.isOver() }),
    hover: (item, monitor) => {
      const mouse = monitor.getClientOffset()
      if (mouse) three.current?.placing.show(item, mouse.x, mouse.y)
    },
    drop: (item, monitor) => {
      const mouse = monitor.getClientOffset()
      three.current?.placing.drop(item, mouse.x, mouse.y)
    },
  })
  // it was dragged out again
  useEffect(() => {
    if (!isOver) three.current?.placing.hide()
  }, [isOver])

  return (
    <div
      ref={(node) => {
        drop(node)
      }}
      className="absolute inset-0"
    >
      <div ref={boxRef} className="absolute inset-0" />
    </div>
  )
}

export default Scene3D
