// Draws a shape with a number instead of a colour on every triangle. Reading
// the picture back tells which triangle lies under which pixel.

import * as THREE from 'three'
import { aim } from './findCamera.jsx'

// Returns { draw, dispose }. draw(view, size) gives
//   at(x, y)  the number of the triangle at a pixel, or -1
//   box       the part of the picture that is not empty
//   camera, size
const numberPen = (renderer, shape) => {
  const flat = shape.toNonIndexed()
  const faces = flat.attributes.position.count / 3
  const colors = new Float32Array(faces * 9)
  for (let f = 0; f < faces; f++) {
    const n = f + 1
    for (let i = 0; i < 3; i++) colors.set([(n & 255) / 255, ((n >> 8) & 255) / 255, ((n >> 16) & 255) / 255], f * 9 + i * 3)
  }
  flat.setAttribute('number', new THREE.BufferAttribute(colors, 3))
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 number; varying vec3 vNumber; void main() { vNumber = number; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vNumber; void main() { gl_FragColor = vec4(vNumber, 1.0); }',
  })
  const scene = new THREE.Scene().add(new THREE.Mesh(flat, material))
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 10)
  const targets = new Map()

  const draw = (view, size) => {
    if (!targets.has(size)) targets.set(size, { target: new THREE.WebGLRenderTarget(size, size, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }), pixels: new Uint8Array(size * size * 4) })
    const { target, pixels } = targets.get(size)
    renderer.setRenderTarget(target)
    renderer.setClearColor('#000000', 1)
    renderer.clear()
    renderer.render(scene, aim(camera, view))
    renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels)
    renderer.setRenderTarget(null)
    const at = (x, y) => {
      const p = ((size - 1 - y) * size + x) * 4 // the graphics chip counts rows from below
      return pixels[p] + pixels[p + 1] * 256 + pixels[p + 2] * 65536 - 1
    }
    const box = { left: size, top: size, right: 0, bottom: 0 }
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (at(x, y) < 0) continue
        if (x < box.left) box.left = x
        if (x > box.right) box.right = x
        if (y < box.top) box.top = y
        if (y > box.bottom) box.bottom = y
      }
    }
    return { at, box, camera, size }
  }

  const dispose = () => {
    for (const { target } of targets.values()) target.dispose()
    material.dispose()
    flat.dispose()
  }
  return { draw, dispose }
}

export default numberPen
