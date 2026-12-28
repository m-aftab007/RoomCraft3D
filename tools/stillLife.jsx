// Several things together in one picture on a see-through background, with
// the same soft light as the rooms. Used for the pictures of the landing page
// (makeLanding.jsx).
//
// things   what stands in the picture, each with its place on the floor
//          (x, z in metres) and how far it is turned (degrees): furniture is
//          made from a sentence { say: 'blue velvet sofa' }, in the same way
//          as in the Model Maker; anything else is an { object }
// look     from where the camera looks: to the right, up, to the front
// sun      the same for the sun
// fill     how much of the picture the things take up
// shadow   how dark the shadow on the floor is, 0 to 1
//
// Returns the picture as a data URL (WebP).

import * as THREE from 'three'
import readWords from '../src/maker/readWords.jsx'
import toItem from '../src/maker/toItem.jsx'
import { modelOf } from '../src/three/buildFurniture.jsx'
import createFine from '../src/three/fineRender.jsx'
import { addLighting, aimSun } from '../src/three/stage.jsx'

// A long shadow does not stop at the edge of the picture as if it was cut
// with scissors, it gets fainter there. The things keep away from the edge.
export const fadeEdges = (picture, edge) => {
  const { width, height } = picture
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const ctx = canvas.getContext('2d')
  ctx.drawImage(picture, 0, 0)
  ctx.globalCompositeOperation = 'destination-in'
  for (const [x, y] of [[width, 0], [0, height]]) {
    const soft = ctx.createLinearGradient(0, 0, x, y)
    for (const [at, alpha] of [[0, 0], [edge / 2, 0.5], [edge, 1], [1 - edge, 1], [1 - edge / 2, 0.5], [1, 0]]) soft.addColorStop(at, `rgba(0, 0, 0, ${alpha})`)
    ctx.fillStyle = soft
    ctx.fillRect(0, 0, width, height)
  }
  return canvas
}

const stillLife = async (things, { width, height, look = [0.5, 0.42, 1], sun, lens = 22, fill = 0.88, shadow = 0.34 }) => {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  renderer.setSize(width, height, false)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap

  const scene = new THREE.Scene()
  const lights = addLighting(scene, renderer)
  const group = new THREE.Group()
  for (const { say, object, x = 0, z = 0, turn = 0 } of things) {
    const holder = new THREE.Group()
    if (say) {
      const { recipe, size } = readWords(say)
      const item = toItem(recipe, size)
      holder.add(await modelOf(item))
      holder.position.y = item.lift
    } else holder.add(object)
    holder.position.x = x
    holder.position.z = z
    holder.rotation.y = THREE.MathUtils.degToRad(turn)
    group.add(holder)
  }
  scene.add(group)
  const box = new THREE.Box3().setFromObject(group, true)
  const [size, middle] = [box.getSize(new THREE.Vector3()), box.getCenter(new THREE.Vector3())]

  // seen only where a shadow falls on it
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: shadow }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  const longest = Math.max(size.x, size.y, size.z)
  aimSun(lights, { x: middle.x, z: middle.z, size: longest * 1.35 })
  if (sun) lights.sun.position.set(middle.x + sun[0] * longest, sun[1] * longest, middle.z + sun[2] * longest)

  // The camera goes back until every corner of every thing is in the picture,
  // and is then moved until they are in its middle
  const camera = new THREE.PerspectiveCamera(lens, width / height, 0.01, 200)
  const points = []
  group.updateMatrixWorld(true)
  group.traverse((object) => {
    const position = object.geometry?.attributes.position
    for (let i = 0; position && i < position.count; i += 3) points.push(new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld))
  })
  const direction = new THREE.Vector3(...look).normalize()
  const target = middle.clone()
  const [right, up] = [new THREE.Vector3(), new THREE.Vector3()]
  let distance = longest * 4
  for (let i = 0; i < 12; i++) {
    camera.position.copy(target).addScaledVector(direction, distance)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    const seen = points.map((point) => point.clone().project(camera))
    const [left, end, low, high] = [Math.min(...seen.map((s) => s.x)), Math.max(...seen.map((s) => s.x)), Math.min(...seen.map((s) => s.y)), Math.max(...seen.map((s) => s.y))]
    const half = Math.tan((lens * Math.PI) / 360) * distance
    camera.matrixWorld.extractBasis(right, up, new THREE.Vector3())
    target.addScaledVector(right, ((left + end) / 2) * half * camera.aspect).addScaledVector(up, ((low + high) / 2) * half)
    distance *= Math.max((end - left) / 2, (high - low) / 2) / fill
  }

  const fine = createFine({ renderer, scene, camera, lights, steps: 96 })
  fine.finish()
  const picture = fadeEdges(renderer.domElement, (1 - fill) / 2).toDataURL('image/webp', 0.88)
  fine.dispose()
  renderer.dispose()
  renderer.forceContextLoss()
  return picture
}

export default stillLife
