import { inspectGlb, readAsset, saveAsset } from './localGlb.mjs'
// Loads the GLTF furniture models from public/models.
//
// The models are Draco compressed, which makes the files much smaller but
// means the geometry has to be unpacked in the browser. DRACOLoader does
// that with the decoder files in public/draco (copied from the three package).

import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js'

const draco = new DRACOLoader()
draco.setDecoderPath('/draco/')
const loader = new GLTFLoader()
loader.setDRACOLoader(draco)

// Every model is downloaded only once. The cache holds the promise, not the
// finished model, so two sofas asked for at the same moment share a single
// download instead of starting two.
const cache = new Map()

// A file can carry a picture of where the soft light of a room does not
// reach (an occlusion map). In some files that picture is empty, which means
// "nowhere at all": in the sun nobody notices, but indoors such a chair turns
// black. An empty one is left out.
let eye = null
const isEmpty = ({ image }) => {
  if (!eye) {
    eye = document.createElement('canvas')
    eye.width = eye.height = 16
  }
  const pen = eye.getContext('2d', { willReadFrequently: true })
  pen.clearRect(0, 0, 16, 16)
  pen.drawImage(image, 0, 0, 16, 16)
  // only the red of the picture is used
  const reds = pen.getImageData(0, 0, 16, 16).data.filter((_, i) => i % 4 === 0)
  return reds.reduce((sum, red) => sum + red, 0) / reds.length < 8
}
const withLight = (scene) => {
  scene.traverse((object) => {
    for (const material of [object.material].flat()) {
      if (material?.aoMap?.image && isEmpty(material.aoMap)) material.aoMap = null
    }
  })
  return scene
}

async function parse(bytes) {
  inspectGlb(bytes)
  const local = new GLTFLoader(new THREE.LoadingManager().setURLModifier(url => {
    if (!url.startsWith('blob:')) throw Error('External resources are disabled.')
    return url
  }))
  local.setDRACOLoader(draco)
  const {scene} = await local.parseAsync(bytes,'')
  let triangles = 0
  scene.traverse(node => {
    if (node.isMesh) triangles += (node.geometry.index || node.geometry.attributes.position).count / 3 * (node.count || 1)
  })
  if (!triangles || triangles > 500000) throw Error('Use a model with 1 to 500,000 triangles.')
  return withLight(scene)
}

export async function importModel(file) {
  if (!/\.glb$/i.test(file.name) || file.size > 12*1024*1024) throw Error('Choose a .glb file up to 12 MB.')
  const bytes = await file.arrayBuffer()
  const scene = await parse(bytes)
  const size = new THREE.Box3().setFromObject(scene,true).getSize(new THREE.Vector3())
  if (![size.x,size.y,size.z].every(n=>Number.isFinite(n) && n>0)) throw Error('Model needs three measurable dimensions.')
  const model = await saveAsset(bytes)
  cache.set(model,Promise.resolve(scene))
  const scale = Math.max(...size.toArray()) > 10 ? 1/Math.max(...size.toArray()) : 1
  return {id:'custom-glb',name:file.name.slice(0,-4).slice(0,45) || 'Imported model',model,
    width:size.x*scale,depth:size.z*scale,height:size.y*scale}
}

const loadModel = (name) => {
  if (!cache.has(name)) {
    const pending = /^local-[a-f0-9]{64}$/.test(name)
      ? readAsset(name).then(parse)
      : loader.loadAsync('/models/' + name + '.glb').then(gltf => withLight(gltf.scene))
    cache.set(name,pending.catch(error => { cache.delete(name); throw error }))
  }
  return cache.get(name)
}

// Makes a copy of a loaded model that is exactly as large as the piece.
//
// Models come in all states: some are not centred, one floats above the
// floor, some face sideways, some were exported in centimetres. So the copy
// is turned, measured, moved to stand on the floor around its own middle,
// and then scaled to the width, height and depth the catalogue gives for it.
export const fitModel = (template, piece) => {
  // A copy shares the heavy parts (geometry and textures) with the original,
  // so ten chairs cost little more than one. SkeletonUtils.clone is used
  // instead of a plain clone() because some models are skinned meshes (built
  // on a skeleton, like animated characters). A plain copy of those stays tied
  // to the original's skeleton and is drawn where the original stands, not
  // where the piece was placed.
  const model = SkeletonUtils.clone(template)
  model.traverse((object) => {
    // marks the shared parts, so that clearing a room does not delete them
    object.userData.shared = true
    if (object.isMesh) {
      object.castShadow = true
      object.receiveShadow = true
    }
  })

  // turn the model first if it was made facing the wrong way, so it is
  // measured the way it will stand
  model.rotation.y = ((piece.turn || 0) * Math.PI) / 180

  // A skinned mesh gets its shape from its skeleton, and the skeleton is
  // normally only worked out when the model is first drawn. Working it out
  // now lets the model be measured before that.
  model.updateMatrixWorld(true)
  model.traverse((object) => {
    if (object.isSkinnedMesh) object.skeleton.update()
  })

  // true asks for an exact measurement from every point of the model. The
  // quick one is loose for parts that are turned inside the file, which left
  // some models a little off centre and smaller than their footprint.
  const box = new THREE.Box3().setFromObject(model, true)
  const size = box.getSize(new THREE.Vector3())
  const centre = box.getCenter(new THREE.Vector3())
  model.position.set(-centre.x, -box.min.y, -centre.z)

  // the scale goes on a group around the model, so it is applied after the move
  const fitted = new THREE.Group()
  fitted.add(model)
  fitted.scale.set(piece.width / size.x, piece.height / size.y, piece.depth / size.z)
  return fitted
}

export default loadModel
