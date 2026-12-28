// The materials of rugs and pictures. They are painted for one piece, in its
// own size and colours (paint/paintings.jsx), so they need the whole recipe and not
// only the name of a material like everything in materials.jsx.
//
// For each of these parts:
//   needs(recipe)  what has to be painted for it, the painting itself first
//                  (a list for paint/paintAhead.jsx)
//   make(recipe)   the finished material

import * as THREE from 'three'
import paint from '../paint/paint.jsx'
import { sizes } from '../paint/patterns.jsx'
import texture, { toTexture } from './textures.jsx'

const PLAIN = { rug: ['#efe6d4', '#1f3a4d'], art: ['#3c5a4e'] } // if a recipe names no second or third colour

// A painting covers its piece once, so it must not start again at the edges
const covering = ({ width, height, colors }) => {
  const map = toTexture(colors, width, height, true)
  map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping
  return map
}

const rug = {
  needs: ({ width, depth, parts, options }) => {
    const { color, color2 = PLAIN.rug[0], color3 = PLAIN.rug[1] } = parts.rug
    return [
      ['rug', { pattern: options.pattern, width, depth, colors: [color, color2, color3] }],
      [options.pattern === 'jute' ? 'wicker' : 'wool'], // its threads
    ]
  },
  make: (recipe) => {
    const [painting, [pile]] = rug.needs(recipe)
    const map = covering(paint(...painting))
    const normalMap = texture(pile).normalMap.clone()
    normalMap.repeat.set(recipe.width / sizes[pile][0], recipe.depth / sizes[pile][1])
    normalMap.needsUpdate = true
    return new THREE.MeshStandardMaterial({ map, normalMap, roughness: 1, vertexColors: true, normalScale: new THREE.Vector2(1.1, 1.1) })
  },
}

const art = {
  needs: ({ width, height, parts, options }) => {
    const { color, color2 = PLAIN.art[0] } = parts.art
    return [['art', { kind: options.art, colors: [color, color2], seed: Math.round(width * 100 + height * 10) }]]
  },
  make: (recipe) => new THREE.MeshStandardMaterial({ map: covering(paint(...art.needs(recipe)[0])), roughness: 0.85 }),
}

// by the name of the part
export default { rug, art }
