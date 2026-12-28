// Writes a piece of furniture as a .glb file. Blender, the 3D viewer of
// Windows and nearly every other 3D program can open it, and so can the
// Import button of the editor.

import * as THREE from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { modelOf } from './buildFurniture.jsx'

const LARGEST = 1024 // pixels of a painted picture; more only makes the file larger

// In the app a model file is given a new colour while it is drawn (see
// recolour.jsx). A file cannot do that, so the colour is painted into a copy
// of its picture here, with the same sums.
const paint = (material) => {
  const { wanted, light } = material.userData.recoloured
  const plain = material.clone()
  plain.userData = {}
  plain.color = new THREE.Color('#ffffff')
  const image = material.map?.image
  if (!image) {
    plain.color.copy(wanted)
    return plain
  }
  const scale = Math.min(1, LARGEST / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  const picture = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const { data } = picture
  // screens store colours brighter than the sums need them
  const real = Array.from({ length: 256 }, (_, i) => new THREE.Color().setRGB(i / 255, 0, 0, THREE.SRGBColorSpace).r)
  const { r, g, b } = material.color
  const stored = (value) => Math.round(255 * (value <= 0.0031308 ? value * 12.92 : 1.055 * Math.min(1, value) ** (1 / 2.4) - 0.055))
  for (let i = 0; i < data.length; i += 4) {
    const bright = (real[data[i]] * r * 0.2126 + real[data[i + 1]] * g * 0.7152 + real[data[i + 2]] * b * 0.0722) / light
    const times = Math.min(2.2, 0.15 + bright * 0.85)
    data[i] = stored(wanted.r * times)
    data[i + 1] = stored(wanted.g * times)
    data[i + 2] = stored(wanted.b * times)
  }
  ctx.putImageData(picture, 0, 0)
  plain.map = new THREE.CanvasTexture(canvas)
  Object.assign(plain.map, { wrapS: material.map.wrapS, wrapT: material.map.wrapT, flipY: material.map.flipY, colorSpace: THREE.SRGBColorSpace })
  return plain
}

// The maker's patterns are lists of numbers (maker/textures.jsx), and a file
// needs pictures. JPEG keeps it small; a pattern with holes has to be PNG.
const asPicture = (pattern, holes) => {
  const { data, width, height } = pattern.image
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0)
  const picture = new THREE.CanvasTexture(canvas)
  const { wrapS, wrapT, flipY, colorSpace } = pattern
  Object.assign(picture, { wrapS, wrapT, flipY, colorSpace, userData: { mimeType: holes ? 'image/png' : 'image/jpeg' } })
  return picture
}
const withPictures = (material) => {
  const patterns = ['map', 'normalMap'].filter((name) => material[name]?.image?.data)
  if (!patterns.length) return material
  const copy = material.clone()
  for (const name of patterns) copy[name] = asPicture(material[name], name === 'map' && material.transparent)
  return copy
}

// Writes any object of the app into a file, as a Blob
export const writeGlb = async (object, name) => {
  const ready = new Map()
  const swap = (material) => {
    if (!ready.has(material)) ready.set(material, material.userData.recoloured ? paint(material) : withPictures(material))
    return ready.get(material)
  }
  object.traverse((mesh) => {
    if (mesh.isMesh) mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material)
    // notes the app keeps on its models mean nothing to other programs
    mesh.userData = {}
  })
  object.name = name
  const scene = new THREE.Scene().add(object)
  const file = await new GLTFExporter().parseAsync(scene, { binary: true, maxTextureSize: LARGEST })
  return new Blob([file], { type: 'model/gltf-binary' })
}

// piece is an item like in My Models
const exportGlb = async (piece) => writeGlb(await modelOf(piece), piece.name)

export default exportGlb
