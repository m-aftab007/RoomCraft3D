// Gives parts of a model file another colour: "make the sofa blue" also for
// the models an artist made.
//
// A model is made of materials, and the colour of cloth or wood is usually
// painted in a picture. Simply tinting that picture would turn a brown sofa
// into a dark muddy blue. So the picture is first taken back to light and
// dark only, measured against its own average, and then given the new
// colour. Folds, seams and grain stay visible, the old colour does not.

import * as THREE from 'three'

// what a material is called in the list and in piece.colors
const keyOf = (material, i) => material.name || 'Part ' + (i + 1)

const materialsOf = (model) => {
  const found = []
  model.traverse((object) => {
    if (!object.isMesh) return
    for (const material of [object.material].flat()) if (!found.includes(material)) found.push(material)
  })
  return found
}

// The average colour of a material: its own colour times that of its picture.
// The picture is drawn into a tiny canvas, which averages it for us.
const averages = new WeakMap()
const averageOf = (material) => {
  if (averages.has(material)) return averages.get(material)
  const color = (material.color || new THREE.Color('#ffffff')).clone()
  const image = material.map?.image
  if (image) {
    try {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 8
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(image, 0, 0, 8, 8)
      const { data } = ctx.getImageData(0, 0, 8, 8)
      const sum = [0, 0, 0]
      let weight = 0
      for (let i = 0; i < data.length; i += 4) {
        for (let k = 0; k < 3; k++) sum[k] += data[i + k] * data[i + 3]
        weight += data[i + 3]
      }
      if (weight) color.multiply(new THREE.Color().setRGB(...sum.map((s) => s / weight / 255), THREE.SRGBColorSpace))
    } catch {
      // a picture that cannot be read counts as white
    }
  }
  averages.set(material, color)
  return color
}

// The parts of a model that can be recoloured: [{ key, color }], the ones
// that cover the most first. template is the untouched model (loadModel).
export const partsOf = (template) => {
  const area = new Map()
  template.updateMatrixWorld(true)
  const box = new THREE.Box3()
  const size = new THREE.Vector3()
  template.traverse((object) => {
    if (!object.isMesh) return
    box.setFromObject(object).getSize(size)
    const covers = size.x * size.y + size.y * size.z + size.x * size.z
    for (const material of [object.material].flat()) area.set(material, (area.get(material) || 0) + covers)
  })
  return materialsOf(template)
    .map((material, i) => ({ key: keyOf(material, i), color: '#' + averageOf(material).getHexString(), covers: area.get(material) || 0 }))
    .sort((a, b) => b.covers - a.covers)
}

// Writes the name of its part on every mesh of a copied model, so a click in
// the 3D view knows what it hit
export const nameParts = (model) => {
  const materials = materialsOf(model)
  model.traverse((object) => {
    if (!object.isMesh) return
    const [material] = [object.material].flat()
    object.userData.part = keyOf(material, materials.indexOf(material))
  })
}

// colors = { [part]: '#rrggbb' }. The model is a copy from fitModel; its
// materials are shared with the original, so the changed ones are copied.
const recolour = (model, colors) => {
  const changed = new Map()
  materialsOf(model).forEach((material, i) => {
    const color = colors[keyOf(material, i)]
    if (!/^#[0-9a-f]{6}$/i.test(color || '')) return
    const average = averageOf(material)
    const light = Math.max(0.02, average.r * 0.2126 + average.g * 0.7152 + average.b * 0.0722)
    const copy = material.clone()
    const wanted = new THREE.Color(color)
    copy.onBeforeCompile = (shader) => {
      shader.uniforms.wanted = { value: wanted }
      shader.uniforms.averageLight = { value: light }
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'uniform vec3 wanted;\nuniform float averageLight;\nvoid main() {')
        // after the picture has been read: keep its light and dark, drop its colour
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float light = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)) / averageLight;
          diffuseColor.rgb = wanted * clamp(mix(1.0, light, 0.85), 0.0, 2.2);`
        )
    }
    copy.customProgramCacheKey = () => 'recoloured'
    copy.userData.recoloured = { wanted, light } // for writing a file, see exportGlb.jsx
    changed.set(material, copy)
  })
  if (changed.size === 0) return
  model.traverse((object) => {
    if (!object.isMesh) return
    const swap = (material) => changed.get(material) || material
    object.material = Array.isArray(object.material) ? object.material.map(swap) : swap(object.material)
    // dispose() leaves shared parts alone, so it is told about the copies
    object.userData.ownMaterials = [object.material].flat().filter((material) => [...changed.values()].includes(material))
  })
}

export default recolour
