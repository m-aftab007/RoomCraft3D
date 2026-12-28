// Makes the pictures of the landing page, for public/landing:
//   story-...     moments of the 3D story (three/storyRoom.jsx). The first one
//                 is shown until the 3D room is ready; all of them take its
//                 place where it cannot be shown (landing/RoomStory.jsx).
//   feature-...   the feature cards
//   studio-...    the tools of the AI Studio
//   preview-...   the living room in the small editor window, with its sofa
//                 in every fabric (landing/FabricScene.jsx)
//
// Nothing here is drawn by hand: they are rooms and furniture made by the app
// itself, so they show what it really does.

import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import previewRoom, { fabrics, sofa } from '../src/data/previewRoom.jsx'
import showRoom from '../src/data/showRoom.jsx'
import standardRecipes from '../src/data/standardRecipes.jsx'
import planSvg from '../src/export/planSvg.jsx'
import startKit from '../src/maker/kit.jsx'
import { board } from '../src/maker/shapes.jsx'
import talk, { newSession, toDesign } from '../src/planner/talk.jsx'
import buildRoom from '../src/three/buildRoom.jsx'
import lowerWalls from '../src/three/cutaway.jsx'
import { buildPencil } from '../src/three/planSheet.jsx'
import renderRoom from '../src/three/renderRoom.jsx'
import createStory from '../src/three/storyRoom.jsx'
import stillLife, { fadeEdges } from './stillLife.jsx'

const load = async (src) => {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

const div = (style) => Object.assign(document.createElement('div'), { style })

// Moments of the story: [name, moment, width, height, half]. The room stands
// in a square in the middle and the picture shows a quarter more of it to
// every side.
const story = async (moments) => {
  const pictures = {}
  for (const [name, moment, width, height, half] of moments) {
    const side = Math.min(width, height) / 1.5
    const box = div(`position: absolute; left: 0; top: 0; width: ${width}px; height: ${height}px`)
    const spot = div(`position: absolute; left: ${(width - side) / 2}px; top: ${(height - side) / 2}px; width: ${side}px; height: ${side}px`)
    box.append(spot)
    document.body.append(box)
    const room = await createStory(box, spot, { signal: new AbortController().signal, pixels: 1 })
    pictures[name] = room.picture(moment, half)
    room.dispose()
    box.remove()
  }
  return pictures
}

// A part of a picture: left, top, width and height from 0 to 1. At its edges
// (this part of it) the picture gets fainter.
const cut = async (picture, left, top, width, height, edge = 0.05) => {
  const image = await load(picture)
  const canvas = Object.assign(document.createElement('canvas'), { width: image.width * width, height: image.height * height })
  canvas.getContext('2d').drawImage(image, -left * image.width, -top * image.height)
  return fadeEdges(canvas, edge).toDataURL('image/webp', 0.88)
}

// ---------- things that are not furniture ----------

const painted = (width, height, paint) => {
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  paint(canvas.getContext('2d'), width, height)
  const picture = new THREE.CanvasTexture(canvas)
  picture.colorSpace = THREE.SRGBColorSpace
  picture.anisotropy = 16
  return picture
}

// What is on the screen of the laptop and the phone: the room in the app. A
// photo makes colours a little darker, so they are painted lighter.
const screen = (room, logo, width, height) =>
  painted(width, height, (ctx) => {
    const bar = Math.min(width, height) * 0.085
    const middle = bar + (height - bar) / 2
    const glow = ctx.createRadialGradient(width / 2, middle, 0, width / 2, middle, Math.max(width, height) * 0.6)
    glow.addColorStop(0, '#2c7a65')
    glow.addColorStop(1, '#10231d')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, width, height)
    const side = Math.min(width * 1.5, height * 1.32)
    ctx.filter = 'brightness(1.22)'
    ctx.drawImage(room, (width - side) / 2, middle - side / 2, side, side)
    ctx.filter = 'none'
    ctx.fillStyle = '#14251f'
    ctx.fillRect(0, 0, width, bar)
    ctx.drawImage(logo, bar * 0.4, bar * 0.24, (bar * 0.52 * logo.width) / logo.height, bar * 0.52)
    ctx.fillStyle = '#f5bd5d'
    ctx.beginPath()
    ctx.roundRect(width - bar * 1.9, bar * 0.25, bar * 1.5, bar * 0.5, bar * 0.14)
    ctx.fill()
  })

const solid = (color, look) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...look })
const block = (w, h, d, r, material, [x, y, z] = [0, 0, 0]) => {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
const glass = (w, h, map) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }))

// six rows of keys. A number is how many keys wide a key is.
const rows = [Array(14).fill(1), [...Array(13).fill(1), 1.5], [1.5, ...Array(13).fill(1)], [1.8, ...Array(11).fill(1), 1.7], [2.3, ...Array(10).fill(1), 2.2], [1, 1, 1, 1.25, 5.5, 1.25, 1, 1, 1]]

const laptop = (picture) => {
  const metal = solid('#b9beb9', { metalness: 0.7, roughness: 0.42 })
  const [keys, dark] = [solid('#20262a', { roughness: 0.62 }), solid('#9da39e', { metalness: 0.6, roughness: 0.6 })]
  const group = new THREE.Group().add(block(0.34, 0.014, 0.235, 0.006, metal, [0, 0.007, 0]), block(0.29, 0.001, 0.112, 0.0004, dark, [0, 0.0139, -0.038]), block(0.112, 0.0012, 0.07, 0.0005, dark, [0, 0.0138, 0.066]))
  const [wide, deep] = [0.284, 0.0182]
  rows.forEach((row, i) => {
    const one = wide / row.reduce((sum, key) => sum + key, 0)
    let x = -wide / 2
    for (const key of row) {
      group.add(block(key * one - 0.0022, 0.0022, deep - 0.0024, 0.0009, keys, [x + (key * one) / 2, 0.0152, -0.038 + (i - 2.5) * deep]))
      x += key * one
    }
  })
  const lid = new THREE.Group().add(block(0.34, 0.226, 0.007, 0.003, metal, [0, 0.113, 0]), block(0.332, 0.217, 0.002, 0.0009, solid('#0b0f0e', { roughness: 0.25 }), [0, 0.1135, 0.0034]))
  const shown = glass(0.32, 0.2, picture)
  shown.position.set(0, 0.1145, 0.0047)
  lid.add(shown)
  lid.position.set(0, 0.012, -0.115)
  lid.rotation.x = -0.3
  return group.add(lid)
}

const phone = (picture) => {
  const group = new THREE.Group().add(block(0.074, 0.154, 0.0085, 0.004, solid('#20302a', { metalness: 0.6, roughness: 0.35 }), [0, 0.077, 0]))
  const shown = glass(0.0675, 0.147, picture)
  shown.position.set(0, 0.077, 0.00445)
  group.add(shown)
  group.rotation.x = -0.24
  return group
}

// A printed sheet that does not lie quite flat: two of its corners curl up
const paper = (map, w, h, y) => {
  const shape = new THREE.PlaneGeometry(w, h, 60, 60)
  const at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const [u, v] = [at.getX(i) / w, at.getY(i) / h] // -0.5 to 0.5
    const curl = (corner, height) => height * Math.max(0, corner - 0.62) ** 2
    at.setZ(i, curl(u + v, 0.22) + curl(-u - v, 0.1))
  }
  shape.computeVertexNormals()
  const page = new THREE.Mesh(shape, solid('#ffffff', { roughness: 0.9, map, side: THREE.DoubleSide }))
  page.rotation.x = -Math.PI / 2
  page.position.y = y
  page.castShadow = page.receiveShadow = true
  return page
}

// The room itself as an architect's model on a base board, with the walls at
// the front and on the right cut low
const miniature = (design, width) => {
  const room = buildRoom(design, () => {})
  const [w, d] = [Math.max(...design.walls.map(({ start }) => start.x)), Math.max(...design.walls.map(({ start }) => start.y))]
  lowerWalls(room, new Map(design.walls.map(({ id, start, end }) => [id, start.x + end.x > w * 1.2 || start.y + end.y > d * 1.2 ? 1 : 0])))
  room.position.set(-w / 2, 0.1, -d / 2)
  const board = block(w + 0.7, 0.1, d + 0.7, 0.03, solid('#f2efe6', { roughness: 0.8 }), [0, 0.045, 0])
  const group = new THREE.Group().add(board, room)
  group.scale.setScalar(width / (w + 0.7))
  return group
}

// a square of cloth, wood or metal to choose from
const sample = (material, color) => {
  const kit = startKit({ parts: { cloth: { material, color } } })
  kit.add('cloth', board(0.34, 0.03, 0.34, 0.01), { at: [0, 0.015, 0] })
  return kit.finish()
}

// ---------- the pictures ----------

const armchairs = [
  { say: 'terracotta velvet armchair', x: -1.12, z: 0.12, turn: 22 },
  { say: 'emerald velvet armchair', x: 0, z: -0.12, turn: 6 },
  { say: 'cognac leather armchair', x: 1.12, z: 0.12, turn: -14 },
]

const library = [
  { say: 'walnut bookshelf 3 feet wide', x: -1.55, z: -0.75, turn: 12 },
  { say: 'cream boucle sofa', x: 0.05, z: -0.42, turn: 4 },
  { say: 'brass floor lamp', x: 1.42, z: -0.72 },
  { say: 'cane lounge chair', x: 1.72, z: 0.38, turn: -34 },
  { say: 'round walnut coffee table', x: 0.12, z: 0.78 },
  { say: 'monstera plant', x: -1.42, z: 0.32 },
  { say: 'emerald velvet pouf', x: -0.72, z: 1.0 },
]

const evening = [
  { say: 'mustard velvet wingback chair', x: 0, z: 0, turn: 24 },
  { say: 'brass arc floor lamp', x: -0.75, z: -0.42, turn: 20 },
  { say: 'round marble side table', x: 0.86, z: 0.16 },
]

const jobs = {
  story: async () => {
    const pictures = await story([
      ['room', 0, 1500, 1500],
      ['story-plan', 1.215, 1500, 1500],
      ['story-walls', 1.95, 1500, 1500],
      ['story-furniture', 3, 1500, 1500],
      ['story-style', 3.97, 1500, 1500],
      ['story-inside', 5.3, 1680, 1050],
    ])
    // the shadow of the board reaches the edge of the picture
    for (const name of Object.keys(pictures)) if (name !== 'story-inside') pictures[name] = await cut(pictures[name], 0, 0, 1, 1, 0.022)
    return pictures
  },
  features: async () => {
    // half plan, half room
    const { room, half } = await story([['room', 3.97, 1200, 1200], ['half', 3.5, 1200, 1200, true]])
    const [inside, logo] = [await load(room), await load('/brand/roomcraft3d-logo-dark.svg')]
    // the exported plan and photo as prints. The lines of the plan are made
    // darker, because the picture is small.
    const plan = await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(planSvg(showRoom).replaceAll('#64796f', '#32483e').replaceAll('#dfe7e1', '#cfdad2')))
    const print = painted(1600, (1600 * plan.height) / plan.width, (ctx, width, height) => ctx.drawImage(plan, 0, 0, width, height))
    const photo = painted(1500, 1125, (ctx, width, height) => {
      ctx.fillStyle = '#1d5949'
      ctx.fillRect(0, 0, width, height)
      ctx.drawImage(inside, width / 2 - height * 0.72, height * -0.22, height * 1.44, height * 1.44)
    })
    const pencil = buildPencil()
    pencil.scale.setScalar(0.06)
    pencil.rotation.set(0, 0.42, Math.PI / 2, 'YXZ')
    pencil.position.y = 0.0074
    return {
      'feature-sync': await cut(half, -0.04, 0.22, 1.06, 0.78),
      'feature-library': await stillLife(library, { width: 1100, height: 700, look: [0.12, 0.34, 1] }),
      'feature-material': await stillLife(armchairs, { width: 1100, height: 520, look: [0.1, 0.4, 1] }),
      'feature-light': await stillLife(evening, { width: 900, height: 800, look: [0.35, 0.34, 1], sun: [-1.1, 0.8, 0.35], shadow: 0.45 }),
      'feature-share': await stillLife(
        [{ object: laptop(screen(inside, logo, 1280, 800)), x: -0.03, turn: 14 }, { object: phone(screen(inside, logo, 540, 1176)), x: 0.17, z: 0.13, turn: -8 }],
        { width: 1000, height: 760, look: [0.18, 0.3, 1] },
      ),
      'feature-export': await stillLife(
        [
          { object: paper(photo, 0.2, 0.15, 0.0003), x: 0.13, z: 0.075, turn: -16 },
          { object: paper(print, 0.21, (0.21 * plan.height) / plan.width, 0.0012), x: -0.085, z: 0.03, turn: 9 },
          { object: miniature(showRoom, 0.2), x: 0.115, z: -0.085, turn: -24 },
          { object: pencil, x: 0.035, z: 0.135 },
        ],
        { width: 1000, height: 760, look: [0.05, 0.78, 1] },
      ),
    }
  },
}

// The tools of the Studio: three layouts for one room, a picture that became
// a model, and a piece with everything about it that can be chosen
const studio = async () => {
  const { session } = await talk(newSession(), 'Living room 16 by 13 feet with a sofa, two armchairs, a coffee table, a rug, a TV unit, a plant and a floor lamp')
  const rooms = session.options.slice(0, 3).map((layout) => miniature(toDesign(session, layout), 0.2))
  const places = [{ x: -0.215, z: -0.03, turn: -14 }, { x: 0, z: 0.05, turn: -20 }, { x: 0.215, z: -0.03, turn: -26 }]

  const wish = 'mustard velvet wingback chair'
  const portrait = await load(await stillLife([{ say: wish, turn: 24 }], { width: 900, height: 1000, look: [0.1, 0.2, 1], fill: 0.72 }))
  const picture = painted(1000, 1240, (ctx, width, height) => {
    ctx.fillStyle = '#fffdf8'
    ctx.fillRect(0, 0, width, height)
    const wall = ctx.createLinearGradient(0, 0, 0, height)
    for (const [at, color] of [[0, '#2f7a68'], [0.66, '#3f8d79'], [0.665, '#c79a6b'], [1, '#b5875a']]) wall.addColorStop(at, color)
    ctx.fillStyle = wall
    ctx.fillRect(56, 56, width - 112, height - 250)
    ctx.drawImage(portrait, 80, 100, width - 160, ((width - 160) * 1000) / 900)
  })
  const standing = paper(picture, 1.0, 1.24, 0)
  standing.rotation.x = 0
  standing.position.set(0, 0.62, 0)
  const frame = new THREE.Group().add(standing)
  frame.rotation.x = -0.16

  const cloths = [['velvet', '#2f5d50'], ['linen', '#d8c7a8'], ['velvet', '#b8603f'], ['leather', '#8c4f2c'], ['wood', '#8a5f41'], ['metal', '#d6a85a']]
  return {
    'studio-designer': await stillLife(rooms.map((object, i) => ({ object, ...places[i] })), { width: 1100, height: 760, look: [0.06, 0.85, 1] }),
    'studio-images': await stillLife([{ object: frame, x: -0.62, z: -0.42, turn: 17 }, { say: wish, x: 0.42, z: 0.1, turn: 4 }], { width: 1100, height: 760, look: [0.1, 0.3, 1] }),
    'studio-models': await stillLife(
      [
        { say: 'emerald velvet armchair with cream pillows', x: 0, z: -0.3, turn: 24 },
        ...cloths.map(([material, color], i) => ({ object: sample(material, color), x: (i - 2.5) * 0.4, z: 0.82 + (i % 2) * 0.05, turn: (i * 37) % 23 - 11 })),
      ],
      { width: 1100, height: 760, look: [0.12, 0.42, 1] },
    ),
  }
}
jobs.studio = studio

// The camera stands where the TV is, so that is left out
const preview = async () => {
  const pictures = {}
  const { parts, ...sofaRecipe } = standardRecipes[sofa.itemId]
  const others = previewRoom.furniture.filter((piece) => !piece.itemId.startsWith('tv'))
  for (const [i, { body, pillows }] of fabrics.entries()) {
    const recipe = { ...sofaRecipe, parts: { ...parts, body, pillows: { ...parts.pillows, color: pillows } } }
    pictures['preview-' + (i + 1)] = await renderRoom({ ...previewRoom, furniture: [...others, { ...sofa, recipe }] }, {
      width: 1120,
      height: 630,
      background: '#dfeaf0', // the sky in the window
      aim: (camera) => {
        camera.fov = 34
        camera.position.set(1.4, 1.75, 5.4)
        camera.lookAt(3.05, 0.86, 0.6)
        camera.updateProjectionMatrix()
      },
      cutaway: true,
      steps: 96,
      capture: (canvas) => canvas.toDataURL('image/webp', 0.86),
    })
  }
  return pictures
}
jobs.preview = preview

// only: some of the jobs above, or nothing for all of them
const makeLanding = async (only) => {
  const pictures = {}
  for (const [name, job] of Object.entries(jobs)) {
    if (only?.length && !only.includes(name)) continue
    document.title = name
    for (const [file, picture] of Object.entries(await job())) pictures['landing/' + file] = picture
  }
  return pictures
}

export default makeLanding
