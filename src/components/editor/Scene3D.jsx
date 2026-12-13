// The 3D view of the room.
//
// It reads the same walls, openings and furniture from the room store as the
// 2D plan does. The two views never talk to each other: whatever is drawn in
// 2D lands in the store, and this component rebuilds the 3D room from the
// store. That is the sync between the views.
//
// The work is split in six effects:
//   1. set up Three.js once (renderer, camera, lights, mouse controls)
//   2. rebuild the room and its wall labels when walls, openings or furniture change
//   3. repaint walls and floor when their colour changes
//   4. switch between the orbit camera and walk mode
//   5. draw the box around the selected piece
//   6. show or hide the wall measurements
//   7. follow the colour theme: the canvas stays see-through over the backdrop

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js'
import useRoomStore from '../../store/useRoomStore.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import useThemeStore from '../../store/useThemeStore.jsx'
import startWalking from '../../three/walkControls.jsx'
import startSelecting from '../../three/selectControls.jsx'
import showSelection from '../../three/selectionBox.jsx'
import buildRoom, { disposeRoom, wallTop } from '../../three/buildRoom.jsx'
import buildLabels, { createLabelGroup } from '../../three/buildLabels.jsx'
import { measure, addLighting, aimSun, placeCamera } from '../../three/stage.jsx'

const Scene3D = () => {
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
  const selectedId = useEditorStore((state) => state.selectedId)
  const showMeasurements = useEditorStore((state) => state.showMeasurements)
  const theme = useThemeStore((state) => state.theme)

  // 1. set up, once
  useEffect(() => {
    const box = boxRef.current

    // the background colour is set by effect 7, which knows the theme
    const scene = new THREE.Scene()

    // alpha lets the canvas be see-through where there is no background,
    // so the editor's backdrop shows around the room
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(window.devicePixelRatio)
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
    const sun = addLighting(scene, renderer)

    // start by looking at the room steeply from above and in front
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200)
    const target = placeCamera(camera, measure(useRoomStore.getState()))

    // OrbitControls: drag to turn around the room, wheel to zoom, right drag to move
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.target.copy(target)
    controls.maxPolarAngle = Math.PI / 2 - 0.05 // do not let the camera go under the floor
    controls.update()

    // Nothing moves by itself in the scene, so there is no animation loop.
    // A new picture is only made when the camera moves or the room changes.
    // The labels are placed again with every picture, so they follow the camera.
    const render = () => {
      renderer.render(scene, camera)
      labelRenderer.render(scene, camera)
    }
    controls.addEventListener('change', render)

    // the labels live in their own group, outside the room, see effect 2
    const labels = createLabelGroup()
    scene.add(labels)

    // keep the picture the same size as the space it is given
    const observer = new ResizeObserver(() => {
      renderer.setSize(box.clientWidth, box.clientHeight)
      labelRenderer.setSize(box.clientWidth, box.clientHeight)
      camera.aspect = box.clientWidth / box.clientHeight
      camera.updateProjectionMatrix()
      render()
    })
    observer.observe(box)

    three.current = { scene, sun, camera, controls, render, labels, canvas: renderer.domElement, room: null }

    // clicking and dragging furniture. getRoom is a function because the
    // room is replaced on every rebuild.
    const stopSelecting = startSelecting({
      camera,
      canvas: renderer.domElement,
      getRoom: () => three.current?.room,
      render,
    })

    // leaving the 3D view: give the graphics memory back
    return () => {
      stopSelecting()
      observer.disconnect()
      controls.dispose()
      if (three.current.room) disposeRoom(three.current.room)
      renderer.dispose()
      renderer.domElement.remove()
      labelRenderer.domElement.remove() // takes all the label elements with it
      three.current = null
    }
  }, [])

  // 2. rebuild the room whenever the store changes
  useEffect(() => {
    const { scene, sun, render } = three.current

    // Throw the old room away and build a new one. Rebuilding everything is
    // simpler than finding out what changed, and fast enough for one room.
    if (three.current.room) {
      scene.remove(three.current.room)
      disposeRoom(three.current.room)
    }
    // The colours are read with getState() instead of from the hooks above.
    // That way a colour change does not rebuild the room (effect 3 below
    // handles it), but a rebuilt room still gets the current colours.
    // render is passed along so the picture is made again each time a
    // furniture model finishes loading.
    const { wallColor, floorColor } = useRoomStore.getState()
    const room = buildRoom({ walls, openings, furniture, wallColor, floorColor }, render)
    scene.add(room)
    three.current.room = room
    // the new room has no selection box yet, so give the selected piece its box again
    showSelection(room, useEditorStore.getState().selectedId)
    // A wall may have been moved or added, so the labels are made again too.
    // They are kept outside the room group, because the room is thrown away
    // on every rebuild and a label's HTML element only leaves the page when
    // the label itself is removed (see buildLabels).
    buildLabels(three.current.labels, walls)

    // the sun follows the room's new size, see three/stage.jsx
    aimSun(sun, measure({ walls, furniture }))

    render()
  }, [walls, openings, furniture])

  // 3. a new wall or floor colour only repaints the shared materials, which
  //    is instant, instead of building every wall and model again
  useEffect(() => {
    const { room, render } = three.current
    room.userData.wallMaterial.color.set(wallColor)
    room.userData.topMaterial.color.set(wallTop(wallColor))
    room.userData.floorMaterial.color.set(floorColor)
    render()
  }, [wallColor, floorColor])

  // 4. walk mode: hand the camera from the mouse to the keyboard, and back
  useEffect(() => {
    if (cameraMode !== 'walk') return
    const { camera, controls, canvas } = three.current

    // remember the orbit view, so leaving walk mode returns to it
    const orbitPosition = camera.position.clone()
    const orbitFov = camera.fov
    controls.enabled = false
    const stopWalking = startWalking(camera, canvas, three.current.render)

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

  // 5. a new selection moves the blue box, without rebuilding the room
  useEffect(() => {
    const { room, render } = three.current
    showSelection(room, selectedId)
    render()
  }, [selectedId])

  // 6. the measurements button, and walk mode, where labels above the walls
  //    would only get in the way of the view
  useEffect(() => {
    const { labels, render } = three.current
    labels.visible = showMeasurements && cameraMode === 'orbit'
    render()
  }, [showMeasurements, cameraMode])

  // 7. no sky colour in either theme: the canvas is see-through, so the
  //    editor's backdrop (.app-backdrop in index.css, navy or mist) shows
  //    around the room, the same as on the 2D plan. Only a repaint is
  //    needed when the theme changes.
  useEffect(() => {
    const { scene, render } = three.current
    scene.background = null
    render()
  }, [theme])

  return <div ref={boxRef} className="absolute inset-0" />
}

export default Scene3D
