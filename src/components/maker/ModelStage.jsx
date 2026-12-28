// A small showroom for one piece of furniture: it stands on a round plinth
// in daylight, can be turned with the mouse, and gets the same soft light as
// the rooms once it rests (three/fineRender.jsx).
//
//   object     the Three.js model. It belongs to the caller, the stage only
//              shows it. Its meshes carry userData.part, the name of the part.
//   size       { width, depth, height } in metres, for the plinth and camera
//   onPick     called with the name of the part that was clicked
//   nameOf     turns a part's name into words, for the little label at the
//              mouse. Without onPick the model can only be turned.
//   arriving   true to let the parts fly together whenever a new model comes
//              in. With a word or number they only do so when it is another
//              one than before, so that a slider does not set them off.
//   turning    true to keep it slowly turning until somebody touches it
//   clear      how many pixels of the lower edge lie under a label or under
//              buttons. The model stands above them, the plinth goes on below.
//   className  must give the stage its height

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { addLighting, aimSun } from '../../three/stage.jsx'
import createFine from '../../three/fineRender.jsx'
import './maker.css'

const ARRIVE = 750 // ms the parts take to fly together
const REST = 160 // ms without a change before the soft light is worked out

// a little too far, then back: things that land look like they have weight
const land = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2

const ModelStage = ({ object, size, onPick, nameOf, arriving = false, turning = false, clear = 0, className = '', label = '3D model' }) => {
  const boxRef = useRef(null)
  const stage = useRef(null)
  const [hint, setHint] = useState(null) // the part under the mouse: { text, x, y }

  // the newest functions for the listeners, which are only added once
  const actions = useRef({})
  useEffect(() => {
    actions.current = { onPick, nameOf }
  })

  // 1. set up, once
  useEffect(() => {
    const box = boxRef.current
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.domElement.style.touchAction = 'pan-y'
    box.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const lights = addLighting(scene, renderer)
    const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 80)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enablePan = false
    controls.enableDamping = true
    controls.maxPolarAngle = Math.PI / 2 - 0.03

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.012, 0.05, 96), new THREE.MeshStandardMaterial({ color: '#ece7dd', roughness: 0.9 }))
    plinth.receiveShadow = true
    scene.add(plinth)
    const holder = new THREE.Group()
    scene.add(holder)

    const fine = createFine({ renderer, scene, camera, lights, steps: 56 })
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // ready: nothing is drawn before the graphics card is ready for it
    const state = { ready: false, gone: false, movers: [], started: 0, busyUntil: 0, flash: null, calm }

    // Pictures are only drawn while something moves: the parts landing, the
    // turntable, or the hand on the mouse. After that the soft light starts.
    let frame = 0
    let rest = 0
    let onScreen = true
    const draw = (now) => {
      const t = Math.min(1, (now - state.started) / ARRIVE)
      for (const { mesh, from, home, delay } of state.movers) {
        const own = Math.min(1, Math.max(0, (t - delay) / (1 - delay)))
        mesh.position.copy(home).addScaledVector(from, 1 - (own < 1 ? land(own) : 1))
        mesh.visible = own > 0
      }
      if (t >= 1) state.movers = []
      if (state.flash) {
        const left = 1 - (now - state.flash.started) / 700
        if (left > 0) state.flash.material.opacity = left * 0.55
        else {
          holder.remove(state.flash.group)
          state.flash.material.dispose()
          state.flash = null
        }
      }
      const moved = controls.update()
      renderer.render(scene, camera)
      if (state.movers.length || state.flash || controls.autoRotate || moved || now < state.busyUntil) frame = requestAnimationFrame(draw)
      else {
        frame = 0
        rest = setTimeout(fine.start, REST)
      }
    }
    const wake = () => {
      if (!state.ready) return
      fine.stop()
      clearTimeout(rest)
      if (!frame && onScreen) frame = requestAnimationFrame(draw)
    }
    // nothing is drawn while the page is scrolled to somewhere else
    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      if (onScreen) return wake()
      cancelAnimationFrame(frame)
      frame = 0
    })
    watcher.observe(box)
    controls.addEventListener('change', wake)
    controls.addEventListener('start', () => {
      controls.autoRotate = false
      wake()
    })

    // The camera looks at the free part of the stage, and the picture goes on
    // below it for the covered part
    let covered = 0
    const fit = (clear = covered) => {
      covered = clear
      const [wide, high] = [box.clientWidth, box.clientHeight]
      if (!wide || !high) return
      renderer.setSize(wide, high)
      camera.setViewOffset(wide, Math.max(high - covered, high * 0.6), 0, 0, wide, high)
      wake()
    }
    const observer = new ResizeObserver(() => fit())
    observer.observe(box)

    // the part under the mouse
    const ray = new THREE.Raycaster()
    const at = new THREE.Vector2()
    const partAt = (e) => {
      const rect = renderer.domElement.getBoundingClientRect()
      at.set(((e.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((e.clientY - rect.top) / rect.height) * 2)
      ray.setFromCamera(at, camera)
      return ray.intersectObject(holder, true).find((hit) => hit.object.userData.part)?.object.userData.part || null
    }
    let press = null
    const onDown = (e) => (press = { x: e.clientX, y: e.clientY })
    const onUp = (e) => {
      const still = press && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 5
      press = null
      const part = still && actions.current.onPick && partAt(e)
      if (part) actions.current.onPick(part)
    }
    const onMove = (e) => {
      if (!actions.current.onPick || e.buttons) return setHint(null)
      const part = partAt(e)
      const text = part && (actions.current.nameOf?.(part) || null)
      renderer.domElement.style.cursor = text ? 'pointer' : 'grab'
      const rect = box.getBoundingClientRect()
      setHint(text ? { text, x: e.clientX - rect.left, y: e.clientY - rect.top } : null)
    }
    const onLeave = () => setHint(null)
    renderer.domElement.addEventListener('pointerdown', onDown)
    renderer.domElement.addEventListener('pointerup', onUp)
    renderer.domElement.addEventListener('pointermove', onMove)
    renderer.domElement.addEventListener('pointerleave', onLeave)

    stage.current = { scene, camera, controls, lights, plinth, holder, fine, state, wake, fit, reach: 0 }
    return () => {
      state.gone = true
      state.ready = false
      cancelAnimationFrame(frame)
      clearTimeout(rest)
      observer.disconnect()
      watcher.disconnect()
      controls.dispose()
      fine.dispose()
      plinth.geometry.dispose()
      plinth.material.dispose()
      scene.environment.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
      stage.current = null
    }
  }, [])

  // 2. the size of the stage
  useEffect(() => stage.current.fit(clear), [clear])

  // 3. a new model takes the place of the old one
  const { width, depth, height } = size
  useEffect(() => {
    const { camera, controls, lights, plinth, holder, fine, state, wake } = stage.current
    holder.clear()
    state.flash = null
    if (object) holder.add(object)

    const round = Math.hypot(width, depth) / 2
    const reach = Math.max(round, height * 0.62)
    plinth.scale.set(round + 0.16, 1, round + 0.16)
    plinth.position.y = -0.026
    aimSun(lights, { x: 0, z: 0, size: Math.max(width, depth, height, 0.5) * 1.35 })

    // The camera keeps its direction and only steps back or closer. At first
    // it stands far enough away for a stage that is narrower than it is high.
    const target = new THREE.Vector3(0, height * 0.46 - reach * 0.08, 0)
    const direction = stage.current.reach ? camera.position.clone().sub(controls.target).normalize() : new THREE.Vector3(0.62, 0.42, 1).normalize()
    const zoom = stage.current.reach ? camera.position.distanceTo(controls.target) / stage.current.reach : 5 * Math.max(1, 1 / camera.aspect)
    camera.position.copy(target).addScaledVector(direction, reach * zoom)
    controls.target.copy(target)
    controls.minDistance = reach * 1.6
    controls.maxDistance = reach * 7
    stage.current.reach = reach

    // Parts fly in from outside and above, the lowest ones first
    state.movers = []
    const isNew = arriving === true || (arriving && arriving !== stage.current.arrived)
    if (arriving) stage.current.arrived = arriving
    if (object && isNew && !state.calm) {
      const box = new THREE.Box3()
      object.updateMatrixWorld(true)
      object.traverse((mesh) => {
        if (!mesh.isMesh) return
        const middle = box.setFromObject(mesh).getCenter(new THREE.Vector3())
        const low = Math.min(1, Math.max(0, middle.y / Math.max(height, 0.01)))
        const from = new THREE.Vector3(middle.x * 0.5, reach * (0.35 + low * 0.5), middle.z * 0.5)
        state.movers.push({ mesh, from, home: mesh.position.clone(), delay: low * 0.45 })
      })
      state.started = performance.now()
    }
    if (state.ready) wake()
    else if (object) {
      fine.getReady().then(() => {
        state.ready = !state.gone
        state.started = performance.now() // the parts have waited in the air
        wake()
      })
    }
    return () => {
      // put the parts back if the model is taken away while they still fly
      for (const { mesh, home } of state.movers) {
        mesh.position.copy(home)
        mesh.visible = true
      }
      state.movers = []
    }
    // arriving only matters at the moment a new model comes in
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [object, width, depth, height])

  // 4. the turntable
  useEffect(() => {
    const { controls, state, wake } = stage.current
    controls.autoRotate = turning && !state.calm
    controls.autoRotateSpeed = 1.1
    wake()
  }, [turning])

  return (
    <div className={className}>
      <div className="relative h-full w-full">
        <div ref={boxRef} role="img" aria-label={label} className="absolute inset-0 overflow-hidden" />
        {hint && (
          <span
            style={{ left: hint.x, top: hint.y }}
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[170%] rounded-lg bg-slate-950/90 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-slate-100 shadow-lg"
          >
            {hint.text}
          </span>
        )}
      </div>
    </div>
  )
}

export default ModelStage
