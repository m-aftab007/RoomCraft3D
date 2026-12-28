// The 3D story of the landing page: how a drawing becomes a room.
//
// A finished living room stands on its own floor plan. While the page is
// scrolled, the furniture leaves, the walls sink back into the paper and a
// pencil draws the plan. Then the walls rise from the lines, the furniture
// lands, a wave gives everything another colour, and at the end the camera
// goes in through the door.
//
// Nothing runs on a clock here. at(p) shows one moment of the story, p being
// the chapter from 0 to LAST, so it can be scrolled forwards and backwards.
// When the page rests, the soft light is worked out (fineRender.jsx).

import * as THREE from 'three'
import { getBounds } from '../canvas/geometry.jsx'
import showRoom, { showRoomToo } from '../data/showRoom.jsx'
import { DRAWING, LAST } from '../data/storyChapters.jsx'
import makePiece from '../maker/makePiece.jsx'
import { random } from '../paint/noise.jsx'
import { WALL_HEIGHT } from './buildWalls.jsx'
import buildRoom, { disposeRoom } from './buildRoom.jsx'
import { recipeOf } from './buildFurniture.jsx'
import lowerWalls from './cutaway.jsx'
import dispose from './dispose.jsx'
import createFine, { QUICK_ONLY } from './fineRender.jsx'
import landPiece, { inOrder, piecesOf } from './landPiece.jsx'
import paintRoom from './paintRoom.jsx'
import aimPhotoCamera from './photoCamera.jsx'
import planSheet from './planSheet.jsx'
import { addLighting, aimSun, measure } from './stage.jsx'

const REST = 200 // ms without a change, before the soft light is worked out
const LENS = 26 // degrees, like a photo of an architect's model
const EYES = 70 // degrees, inside the room

const clamp = (t) => Math.min(1, Math.max(0, t))
const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))
// how far p is between two moments, with a soft start and end
const between = (p, from, to) => smooth((p - from) / (to - from))
const mix = (a, b, t) => a + (b - a) * t

// ---------- the camera ----------

// Outside: which way it looks at the room, see photoCamera.jsx
const views = [
  [0, { elevation: 36, turn: 33, fill: 0.91 }],
  [0.85, { elevation: 89.8, turn: 0, fill: 0.74 }],
  [1.2, { elevation: 89.8, turn: 0, fill: 0.74 }],
  [2, { elevation: 40, turn: -27, fill: 0.93 }],
  [3, { elevation: 34, turn: 24, fill: 0.97 }],
  [4, { elevation: 31, turn: 41, fill: 0.99 }],
]

// Inside: [p, where it stands, what it looks at]. The door is in the front
// wall, near the right corner.
const walk = [
  [4.45, [4.75, 1.95, 7.6], [4.2, 1.05, 1.5]],
  [4.72, [4.57, 1.62, 4.75], [3.3, 1.05, 0.9]],
  [5, [4.35, 1.56, 3.55], [1.9, 0.95, 0.9]],
  [LAST, [3.75, 1.52, 3.5], [0.6, 1.0, 1.5]],
]

const cameraPath = () => {
  const lens = new THREE.PerspectiveCamera(LENS, 1, 0.1, 200)
  const stops = views.map(([p, view]) => {
    const target = aimPhotoCamera(lens, null, showRoom, view)
    return { p, target, arm: new THREE.Spherical().setFromVector3(lens.position.clone().sub(target)) }
  })
  const curve = (which) => new THREE.CatmullRomCurve3(walk.map((stop) => new THREE.Vector3(...stop[which])), false, 'centripetal')
  const [feet, eyes] = [curve(1), curve(2)]
  const along = (p) => {
    const i = Math.min(walk.length - 2, Math.max(0, walk.findIndex(([when]) => when > p) - 1))
    return (i + clamp((p - walk[i][0]) / (walk[i + 1][0] - walk[i][0]))) / (walk.length - 1)
  }

  const [target, from] = [new THREE.Vector3(), new THREE.Vector3()]
  const arm = new THREE.Spherical()
  // look is where the mouse is, from -1 to 1 both ways
  return (camera, p, look) => {
    const next = stops.findIndex(({ p: when }) => when > p)
    const [a, b] = next < 0 ? [stops.at(-1), stops.at(-1)] : [stops[Math.max(0, next - 1)], stops[next]]
    const t = a === b ? 0 : smooth((p - a.p) / (b.p - a.p))
    target.lerpVectors(a.target, b.target, t)
    // seen from straight above there is nothing to look around
    const flat = Math.min(1, Math.min(mix(a.arm.phi, b.arm.phi, t), 0.6) / 0.6)
    arm.set(mix(a.arm.radius, b.arm.radius, t), mix(a.arm.phi, b.arm.phi, t) - look.y * 0.07 * flat, mix(a.arm.theta, b.arm.theta, t) + look.x * 0.13 * flat)
    from.setFromSpherical(arm).add(target)

    const inside = clamp((p - 4) / (walk[0][0] - 4))
    camera.fov = LENS
    if (inside > 0) {
      const s = along(p)
      const t = smooth(inside)
      // coming closer, the lens opens, so the room does not jump forward
      const [far, near] = [from.distanceTo(target), feet.getPoint(0).distanceTo(eyes.getPoint(0))]
      const reach = Math.exp(mix(Math.log(far), Math.log(near), t)) / far
      from.sub(target).multiplyScalar(reach).add(target)
      const goal = feet.getPoint(s)
      from.lerp(goal, t ** 2)
      target.lerp(eyes.getPoint(s), t)
      if (inside === 1) target.add(new THREE.Vector3(look.x * 0.5, -look.y * 0.25, -look.x * 0.4))
      camera.fov = mix(LENS, EYES, t)
    }
    camera.position.copy(from)
    camera.lookAt(target)
  }
}

// ---------- outside the windows ----------

// Out of focus, as in a photo taken indoors: the sky, a hedge, trees, and the
// round spots of light that a lens makes of the sun between the leaves. It is
// painted on the inside of a wide tube around the room.
const buildGarden = (x, z) => {
  const [width, height, tall, far] = [2048, 512, 16, 18] // the picture in pixels, the tube in metres
  const y = (metres) => height / 2 - ((metres - 1.5) / tall) * height
  const across = width / (2 * Math.PI * far) // pixels to a metre
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const ctx = canvas.getContext('2d')
  const next = random(11)
  const sky = ctx.createLinearGradient(0, 0, 0, height)
  for (const [at, color] of [[0, '#9fcbf0'], [y(3) / height, '#eef6fb'], [y(0.2) / height, '#f4f6e6'], [y(0) / height, '#a6c877'], [1, '#7da65c']]) sky.addColorStop(at, color)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)

  // a blot is painted at both ends of the picture, where they meet
  const blot = (at, up, wide, high, color) => {
    ctx.fillStyle = color
    for (const shift of [-width, 0, width]) {
      ctx.beginPath()
      ctx.ellipse(at + shift, y(up), wide * across, (high / tall) * height, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  const pick = (colors) => colors[Math.floor(next() * colors.length)]
  ctx.filter = 'blur(9px)'
  for (let i = 0; i < 44; i++) blot(next() * width, 2.2 + next() * 2.4, 1.6 + next() * 1.8, 1.4 + next() * 1.5, pick(['#8db978', '#a7cb8c', '#7dac74', '#b9d59b']))
  ctx.filter = 'blur(5px)'
  for (let i = 0; i < 90; i++) blot((i / 90) * width + next() * 20, 0.5 + next() * 0.4, 0.9 + next() * 0.6, 0.6 + next() * 0.4, pick(['#5f9150', '#6fa35a', '#4f8049', '#82b266']))
  ctx.filter = 'blur(2px)'
  for (let i = 0; i < 260; i++) blot(next() * width, 0.6 + next() * 4.4, 0.1 + next() * 0.17, 0.1 + next() * 0.17, `rgba(${pick(['250, 252, 214', '214, 236, 170', '255, 255, 245'])}, ${0.16 + next() * 0.3})`)

  const picture = new THREE.CanvasTexture(canvas)
  picture.colorSpace = THREE.SRGBColorSpace
  picture.wrapS = THREE.RepeatWrapping
  const material = new THREE.MeshBasicMaterial({ map: picture, side: THREE.BackSide, transparent: true, depthWrite: false })
  material.color.setScalar(1.35) // it is brighter out there than in the room
  const garden = new THREE.Mesh(new THREE.CylinderGeometry(far, far, tall, 48, 1, true), material)
  garden.position.set(x, 1.5, z)
  garden.renderOrder = -2
  garden.visible = false
  return garden
}

// ---------- the room ----------

// Where a room is cut off, its edge glows like the front of a wave
const glowAtEdge = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `float inside = clippingPlanes[0].w - dot(vClipPosition, clippingPlanes[0].xyz);
    outgoingLight = mix(outgoingLight, vec3(1.0, 0.5, 0.1) * 1.25, 1.0 - smoothstep(0.0, 0.06, inside));
    #include <opaque_fragment>`,
  )
}

// A room whose materials are its own, so a clipping plane can cut it off
// without cutting off other rooms that share them
const ownRoom = (design, plane, onChange) => {
  const room = buildRoom(design, onChange)
  const own = new Map()
  room.traverse((object) => {
    if (!object.isMesh) return
    const swap = (material) => {
      if (!own.has(material)) own.set(material, Object.assign(material.clone(), { clippingPlanes: [plane], clipShadows: true, onBeforeCompile: glowAtEdge }))
      return own.get(material)
    }
    object.material = Array.isArray(object.material) ? object.material.map(swap) : swap(object.material)
  })
  const { floorMaterial, wallMaterial, topMaterial } = room.userData
  const pieces = inOrder(piecesOf(room))
  return {
    room,
    pieces,
    homes: pieces.map((piece) => piece.position.y),
    floor: own.get(floorMaterial),
    walls: [own.get(wallMaterial), own.get(topMaterial)],
    materials: [...own.values()],
  }
}

// box is the element the canvas is put in; spot is an element inside it where
// the room should stand. The camera's picture fills the spot exactly, and the
// rest of the canvas shows what is around it. pixels: how many the picture
// gets for each one of the page, if that is not to be worked out here.
const createStory = async (box, spot, { signal, pixels }) => {
  const rest = () => new Promise((done) => setTimeout(done, 0))
  // The patterns are painted by workers, beside the page. The plan is drawn
  // and the lights are put up while they are busy.
  const painted = Promise.all([paintRoom(showRoom), paintRoom(showRoomToo)])
  const plan = await planSheet(showRoom)
  if (signal.aborted) return null

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  const phone = window.matchMedia('(max-width: 767px)').matches
  // Thin seams and curtain folds need a few more pixels than an ordinary
  // screen has. See `watch` for graphics cards that cannot keep up with that.
  renderer.setPixelRatio(pixels ?? (phone ? Math.min(window.devicePixelRatio, 2) : Math.min(Math.max(window.devicePixelRatio, 1.2), 1.5)))
  renderer.setClearColor('#000000', 0)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.localClippingEnabled = true

  const scene = new THREE.Scene()
  const lights = addLighting(scene, renderer)
  if (phone) lights.sun.shadow.mapSize.set(1024, 1024)
  const stage = measure(showRoom)
  aimSun(lights, { ...stage, size: stage.size + 1.6 })
  const camera = new THREE.PerspectiveCamera(LENS, 1, 0.1, 200)
  camera.layers.enable(QUICK_ONLY)
  const fine = createFine({ renderer, scene, camera, lights, steps: 40, maxPixels: 2.8e6 })
  const place = cameraPath()

  // the mat throws a soft shadow on the page itself
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.42 }))
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(stage.x, -0.6, stage.z)
  shadow.receiveShadow = true
  const garden = buildGarden(stage.x, stage.z)
  scene.add(plan.group, shadow, garden)

  // The furniture is made one by one, so the page stays smooth meanwhile
  await painted
  for (const piece of [...showRoom.furniture, ...showRoomToo.furniture]) {
    if (signal.aborted) return null
    makePiece(recipeOf(piece), piece)
    await rest()
  }

  // two versions of the room, and the wave between them: the first one is
  // shown on one side of a moving plane and the second on the other
  const [first, second] = [new THREE.Plane(new THREE.Vector3(1, 0, 0.45).normalize()), new THREE.Plane(new THREE.Vector3(-1, 0, -0.45).normalize())]
  const wake = () => draw()
  const one = ownRoom(showRoom, first, wake)
  await rest()
  const two = ownRoom(showRoomToo, second, wake)
  if (signal.aborted) return null
  scene.add(one.room, two.room)
  const bounds = getBounds({ walls: showRoom.walls, furniture: [] })
  const reach = [[bounds.minX, bounds.minY], [bounds.maxX, bounds.maxY]].map(([x, z], i) => first.normal.x * x + first.normal.z * z + (i ? 0.4 : -0.4))

  // ---------- one moment ----------

  let p = 0
  const look = { x: 0, y: 0 } // how far the camera is turned by the mouse, -1 to 1
  const mouse = { x: 0, y: 0 } // and where the mouse is
  const down = new Map()
  const outwards = new Map(
    showRoom.walls.map((wall) => {
      const [x, z] = [(wall.start.x + wall.end.x) / 2 - stage.x, (wall.start.y + wall.end.y) / 2 - stage.z]
      return [wall.id, new THREE.Vector2(x, z).normalize()]
    }),
  )

  const fade = (material, opacity) => Object.assign(material, { opacity, transparent: opacity < 1 })
  const setRoom = ({ room, pieces, homes, floor, walls }, grown, furnished) => {
    room.visible = grown > 0
    if (!room.visible) return
    lowerWalls(room, down, grown)
    // the drawn lines turn into walls, and the paper into a floor
    walls.forEach((material) => fade(material, clamp(grown * 14)))
    fade(floor, clamp((grown - 0.05) * 3))
    room.children.forEach((child) => {
      // the dark rims and the ceiling belong to standing walls
      if (child.isMesh && child.material !== floor) child.visible = grown > 0.35
    })
    pieces.forEach((piece, i) => {
      const from = (i / pieces.length) * 0.72
      const t = clamp((furnished - from) / 0.28)
      landPiece(piece, homes[i], t)
      if (t === 0) piece.visible = false
      else if (!piece.userData.wallBlock) piece.visible = true
    })
  }

  const compose = () => {
    // the camera, and the walls in front of it
    const [width, height] = [box.clientWidth, box.clientHeight]
    const home = { x: spot.offsetLeft, y: spot.offsetTop, size: spot.offsetWidth }
    const whole = Math.max(width, height)
    const inside = between(p, 4.05, 4.6)
    const size = mix(home.size, whole, inside)
    const [x, y] = [mix(home.x, (width - whole) / 2, inside), mix(home.y, (height - whole) / 2, inside)]
    place(camera, p, look)
    camera.setViewOffset(size, size, -x, -y, width, height)
    const towards = new THREE.Vector2(camera.position.x - stage.x, camera.position.z - stage.z).normalize()
    const above = clamp((camera.position.y - WALL_HEIGHT) / 2) // from below the top, walls are walls
    for (const [id, out] of outwards) down.set(id, clamp((out.dot(towards) - 0.05) / 0.3) * (1 - between(p, 4.06, 4.38)) * (inside > 0 ? 1 : Math.max(above, 0)))

    // the story
    const grown = p < 1 ? 1 - between(p, 0.38, 0.78) : between(p, 1.22, 1.92)
    const furnished = p < 1 ? 1 - clamp((p - 0.03) / 0.5) : clamp((p - 2.12) / 0.8)
    const wave = between(p, 3.15, 3.92)
    plan.draw(p < DRAWING.from ? 1 : clamp((p - DRAWING.from) / (DRAWING.to - DRAWING.from)))
    const edge = mix(reach[0], reach[1], wave)
    first.constant = -edge
    second.constant = edge
    setRoom(one, wave < 1 ? grown : 0, furnished)
    setRoom(two, wave > 0 ? grown : 0, furnished)

    // comes while the camera goes through the door
    garden.material.opacity = between(p, 4.42, 4.66)
    garden.visible = garden.material.opacity > 0
  }

  let timer = 0
  let frame = 0
  let before = 0
  let slow = 0
  let gone = false
  const draw = () => {
    if (frame || gone) return
    fine.stop()
    clearTimeout(timer)
    frame = requestAnimationFrame((now) => {
      frame = 0
      const took = now - before
      before = now
      // the room follows the mouse, a little behind it
      const far = Math.hypot(mouse.x - look.x, mouse.y - look.y)
      const step = far < 0.004 ? 1 : 1 - Math.exp(-Math.min(took, 50) / 170)
      look.x += (mouse.x - look.x) * step
      look.y += (mouse.y - look.y) * step
      compose()
      renderer.render(scene, camera)
      if (step < 1) draw()
      else timer = setTimeout(fine.start, REST)
      requestAnimationFrame((next) => watch(next - now))
    })
  }
  // A graphics card that keeps coming late gets fewer pixels to draw
  const watch = (cost) => {
    slow = Math.max(0, slow + (cost > 28 ? 1 : -0.5))
    if (gone || slow < 10 || renderer.getPixelRatio() < 0.7) return
    renderer.setPixelRatio(renderer.getPixelRatio() * 0.8)
    slow = 0
  }

  const observer = new ResizeObserver(() => {
    if (!box.clientWidth) return
    renderer.setSize(box.clientWidth, box.clientHeight)
    draw()
  })

  // Everything is sent to the graphics card before it is needed, so that
  // nothing stumbles while the page is scrolled: first the programs that draw
  // it, for the screen and for the soft light, solid and while it fades in...
  const tiny = new THREE.WebGLRenderTarget(1, 1)
  for (const [moment, where] of [[1.25, null], [0, null], [0, tiny]]) {
    p = moment
    compose()
    one.room.visible = two.room.visible = true
    renderer.setRenderTarget(where)
    await renderer.compileAsync(scene, camera)
    if (signal.aborted) break
  }
  // ...then the shapes and patterns, one thing at a time
  const things = [plan.group, garden, ...one.room.children, ...two.room.children]
  for (const thing of things) {
    if (signal.aborted) break
    for (const each of things) each.visible = each === thing
    renderer.render(scene, camera)
    await rest()
  }
  for (const thing of things) thing.visible = true
  renderer.setRenderTarget(null)
  tiny.dispose()
  if (signal.aborted) {
    renderer.dispose()
    return null
  }
  box.prepend(renderer.domElement)
  observer.observe(box)

  return {
    at: (next) => {
      if (Math.abs(next - p) < 0.0004) return
      p = next
      draw()
    },
    // where the mouse is, from -1 to 1
    look: (x, y) => {
      Object.assign(mouse, { x, y })
      draw()
    },
    // One moment as a finished picture, a data URL (tools/makeLanding.jsx).
    // half: leaves out what is behind the wave, so the plan shows there, and
    // the fan, which would hang in the air without its ceiling
    picture: (moment, half) => {
      renderer.setSize(box.clientWidth, box.clientHeight)
      p = moment
      compose()
      if (half) {
        two.room.visible = false
        one.pieces.forEach((piece, i) => (piece.visible &&= one.homes[i] < 1.6))
      }
      fine.finish()
      return renderer.domElement.toDataURL('image/webp', 0.86)
    },
    dispose: () => {
      gone = true
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      observer.disconnect()
      fine.dispose()
      for (const { room, materials } of [one, two]) {
        for (const material of materials) material.dispose()
        disposeRoom(room)
      }
      dispose(plan.group)
      dispose(garden)
      scene.environment.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}

export default createStory
