// Opens the file the 3D service sends back and prepares it for painting: one
// single surface whose neighbouring triangles share their corners, standing
// in the middle and 1 long.

import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

// bytes: the .glb file as an ArrayBuffer
const readShape = async (bytes) => {
  const { scene } = await new GLTFLoader().parseAsync(bytes, '')
  scene.updateMatrixWorld(true)
  const pieces = []
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return
    const plain = new THREE.BufferGeometry()
    const { position } = mesh.geometry.attributes
    plain.setAttribute('position', new THREE.BufferAttribute(new Float32Array(position.array), 3))
    if (mesh.geometry.index) plain.setIndex([...mesh.geometry.index.array])
    pieces.push((plain.index ? plain : mergeVertices(plain)).applyMatrix4(mesh.matrixWorld))
  })
  if (!pieces.length) throw new Error('The 3D service sent an empty file. Please try again.')
  let shape = mergeVertices(mergeGeometries(pieces), 1e-5)
  shape.computeBoundingBox()
  const size = shape.boundingBox.getSize(new THREE.Vector3())
  const middle = shape.boundingBox.getCenter(new THREE.Vector3())
  shape.translate(-middle.x, -middle.y, -middle.z)
  const longest = Math.max(size.x, size.y, size.z)
  shape.scale(1 / longest, 1 / longest, 1 / longest)

  // points almost on top of each other become one, and the triangles that
  // vanish with that are dropped
  shape = mergeVertices(shape, 0.0025)
  const corners = shape.index.array
  const kept = []
  for (let i = 0; i < corners.length; i += 3) {
    const [a, b, c] = corners.subarray(i, i + 3)
    if (a !== b && b !== c && a !== c) kept.push(a, b, c)
  }
  shape.setIndex(new THREE.BufferAttribute(new Uint32Array(kept), 1))
  shape.computeBoundingBox()
  return shape
}

export default readShape
