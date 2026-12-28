// Makes Three.js textures of the patterns in paint/patterns.jsx.
//
// texture(name) returns { map, normalMap }: the pattern, and the small bumps
// that catch the light. Every pattern becomes a texture once, when it is
// first needed, and is then shared by all the furniture that uses it. How
// much of a piece one repeat covers is written there too (sizes).

import * as THREE from 'three'
import paint from '../paint/paint.jsx'

// isColor: a picture has its colours stored the way a screen shows them, a
// normal map has plain numbers
export const toTexture = (data, width, height, isColor) => {
  const texture = new THREE.DataTexture(data, width, height)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 8 // keeps the pattern sharp when seen at a flat angle
  if (isColor) texture.colorSpace = THREE.SRGBColorSpace
  texture.needsUpdate = true
  return texture
}

const made = new Map()

const texture = (name) => {
  if (!made.has(name)) {
    const { width, height, colors, bumps } = paint(name)
    made.set(name, {
      map: toTexture(colors, width, height, true),
      normalMap: bumps ? toTexture(bumps, width, height, false) : null,
    })
  }
  return made.get(name)
}

export default texture
