// Collects the shapes of one piece of furniture and joins them.
//
// A builder (the files in build/) asks for a kit, adds shape after shape and
// says which part each one belongs to: "body", "legs", "top"... All shapes
// of a part are joined into one mesh with one material. A sofa of fifty
// shapes then costs the graphics card only three or four drawings, and "make
// the legs gold" only has to change one material.

import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildMaterial, patternSize } from './materials.jsx'
import painted from './paintedMaterials.jsx'
import softShade from './softShade.jsx'
import { random } from '../paint/noise.jsx'

const AXES = ['x', 'y', 'z']
const UP = new THREE.Vector3(0, 1, 0)

// Lays the pattern over a shape as if it was wrapped from the front, the top
// and the side. Wood grain follows the longest side, the way boards are cut.
// Points where the wrapping changes direction are doubled, so that each side
// can have its own place in the pattern.
const wrap = (geometry) => {
  const { position, normal, shade } = geometry.attributes
  const { index } = geometry
  const span = new THREE.Box3().setFromBufferAttribute(position).getSize(new THREE.Vector3())
  const grain = AXES.toSorted((a, b) => span[b] - span[a])[0]

  const known = new Map()
  const out = { position: [], normal: [], uv: [], shade: [], index: [] }
  const [p, q, r, facing] = [0, 0, 0, 0].map(() => new THREE.Vector3())
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    p.fromBufferAttribute(position, corners[0])
    q.fromBufferAttribute(position, corners[1]).sub(p)
    r.fromBufferAttribute(position, corners[2]).sub(p)
    facing.crossVectors(q, r)
    const flat = AXES.reduce((best, axis) => (Math.abs(facing[axis]) > Math.abs(facing[best]) ? axis : best), 'x')
    const [first, second] = AXES.filter((axis) => axis !== flat)
    const [u, v] = second === grain ? [second, first] : [first, second]

    for (const corner of corners) {
      const key = corner * 3 + AXES.indexOf(flat)
      if (!known.has(key)) {
        known.set(key, out.position.length / 3)
        p.fromBufferAttribute(position, corner)
        out.position.push(p.x, p.y, p.z)
        out.uv.push(p[u], p[v])
        out.normal.push(normal.getX(corner), normal.getY(corner), normal.getZ(corner))
        out.shade.push(shade ? shade.getX(corner) : 1)
      }
      out.index.push(known.get(key))
    }
  }
  const wrapped = new THREE.BufferGeometry()
  wrapped.setAttribute('position', new THREE.Float32BufferAttribute(out.position, 3))
  wrapped.setAttribute('normal', new THREE.Float32BufferAttribute(out.normal, 3))
  wrapped.setAttribute('uv', new THREE.Float32BufferAttribute(out.uv, 2))
  wrapped.setAttribute('shade', new THREE.Float32BufferAttribute(out.shade, 1))
  wrapped.setIndex(out.index)
  geometry.dispose()
  return wrapped
}

// recipe.parts lists the materials: { body: { material, color }, ... }
const startKit = (recipe) => {
  const { parts } = recipe
  const groups = new Map() // part name -> its shapes
  const thin = {} // part name -> see letThrough
  const next = random(7)
  const place = new THREE.Object3D()
  const around = new THREE.Quaternion()

  // Adds a shape to a part.
  //   at    where its middle goes: [x, y, z]
  //   turn  how it is turned, in degrees around x, y and z
  //   spin  turned once more afterwards, around the upright axis (for leaves:
  //         first lean it, then point it in its direction)
  //   size  stretches it: a number or [x, y, z]
  //   flat  the shape brings its own place in the pattern (rugs, pictures)
  const add = (part, shape, { at = [0, 0, 0], turn = [0, 0, 0], spin = 0, size = 1, flat = false } = {}) => {
    if (!shape.attributes.normal) shape.computeVertexNormals()
    const geometry = shape.attributes.uv ? shape : wrap(shape)
    if (!geometry.attributes.shade) {
      const even = new Float32Array(geometry.attributes.position.count).fill(1)
      geometry.setAttribute('shade', new THREE.BufferAttribute(even, 1))
    }

    // Every board is cut from another place of the pattern, so two planks
    // never show the same knots. The pattern is measured in metres up to
    // here, now it is turned into repeats.
    if (!flat) {
      const [across, down] = patternSize(parts[part].material)
      const [shiftU, shiftV] = [next(), next()]
      const { uv } = geometry.attributes
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / across + shiftU, uv.getY(i) / down + shiftV)
    }

    place.position.set(...at)
    place.rotation.set(...turn.map((degrees) => (degrees * Math.PI) / 180))
    if (spin) place.quaternion.premultiply(around.setFromAxisAngle(UP, (spin * Math.PI) / 180))
    place.scale.set(...(Array.isArray(size) ? size : [size, size, size]))
    place.updateMatrix()
    geometry.applyMatrix4(place.matrix)

    // a shape mirrored by a negative size is inside out, so its triangles
    // are turned around
    if (place.matrix.determinant() < 0) {
      const { index } = geometry
      for (let i = 0; i < index.count; i += 3) {
        const keep = index.getX(i)
        index.setX(i, index.getX(i + 2))
        index.setX(i + 2, keep)
      }
    }
    if (!groups.has(part)) groups.set(part, [])
    groups.get(part).push(geometry)
  }

  // Thin cloth such as a curtain lets some of the daylight through, so it is
  // never as dark as a cushion in the shade. share: how much, 0 to 1
  const letThrough = (name, share) => (thin[name] = share)

  // Joins everything and returns the finished piece
  const finish = () => {
    const piece = new THREE.Group()
    const names = [...groups.keys()]
    const joined = names.map((name) => {
      const shapes = groups.get(name)
      const one = mergeGeometries(shapes)
      for (const shape of shapes) shape.dispose()
      return one
    })
    const solid = names.map((name) => !['glass', 'cane'].includes(parts[name].material))
    const shiny = names.map((name) => ['metal', 'chrome', 'mirror'].includes(parts[name].material))
    softShade(joined, { solid, shiny }, THREE)

    names.forEach((name, i) => {
      const material = painted[name] ? painted[name].make(recipe) : buildMaterial(parts[name])
      if (thin[name]) {
        material.emissive = material.color.clone()
        material.emissiveIntensity = thin[name]
      }
      const mesh = new THREE.Mesh(joined[i], material)
      mesh.name = name
      mesh.userData.part = name // which part was clicked, on the Model Maker page
      mesh.castShadow = parts[name].material !== 'glass'
      mesh.receiveShadow = true
      piece.add(mesh)
    })
    return piece
  }

  return { add, letThrough, finish }
}

export default startKit
