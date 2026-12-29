// What a part can be made of. Each entry says which pattern it uses
// (paint/patterns.jsx) and how it behaves in the light:
//   roughness  0 is a mirror, 1 is chalk
//   metalness  1 for bare metal, 0 for everything else
//   bump       how strongly the small bumps of the pattern are felt
//   sheen      the soft glow at the edges of velvet and wool
//   coat       a layer of clear lacquer on top
//   see        how solid it is, for glass
//   holes      the pattern has holes you can look through
//   glow       lit from inside, for lamp shades
//   white      it glows in its own colour; without this, warm like a bulb
// group sorts them in the material picker of the Model Maker page.

import * as THREE from 'three'
import { sizes } from '../paint/patterns.jsx'
import texture from './textures.jsx'

const materials = {
  linen: { label: 'Linen', group: 'Fabric', pattern: 'cloth', roughness: 0.95, bump: 0.7 },
  velvet: { label: 'Velvet', group: 'Fabric', pattern: 'smoothCloth', roughness: 0.75, bump: 0.35, sheen: 1 },
  boucle: { label: 'Bouclé', group: 'Fabric', pattern: 'wool', roughness: 1, bump: 1, sheen: 0.35 },
  cotton: { label: 'Cotton', group: 'Fabric', pattern: 'cotton', roughness: 0.95, bump: 0.6 },
  leather: { label: 'Leather', group: 'Fabric', pattern: 'leather', roughness: 0.46, bump: 0.55 },

  wood: { label: 'Wood', group: 'Hard', pattern: 'wood', roughness: 0.52, bump: 0.5 },
  paint: { label: 'Painted wood', group: 'Hard', roughness: 0.42 },
  gloss: { label: 'High gloss', group: 'Hard', roughness: 0.3, coat: 1 },
  cane: { label: 'Cane', group: 'Hard', pattern: 'cane', roughness: 0.6, bump: 0.8, holes: true },
  wicker: { label: 'Wicker', group: 'Hard', pattern: 'wicker', roughness: 0.8, bump: 1 },
  marble: { label: 'Marble', group: 'Hard', pattern: 'marble', roughness: 0.16 },
  stone: { label: 'Stone', group: 'Hard', pattern: 'stone', roughness: 0.85, bump: 0.6 },
  ceramic: { label: 'Ceramic', group: 'Hard', roughness: 0.22 },
  plastic: { label: 'Plastic', group: 'Hard', roughness: 0.38 },

  metal: { label: 'Metal', group: 'Metal and glass', roughness: 0.27, metalness: 1 },
  iron: { label: 'Matt metal', group: 'Metal and glass', roughness: 0.52, metalness: 0.55 },
  steel: { label: 'Brushed steel', group: 'Metal and glass', roughness: 0.4, metalness: 0.72 },
  chrome: { label: 'Chrome', group: 'Metal and glass', roughness: 0.07, metalness: 1 },
  glass: { label: 'Glass', group: 'Metal and glass', roughness: 0.03, see: 0.32 },
  mirror: { label: 'Mirror', group: 'Metal and glass', roughness: 0.03, metalness: 1 },

  // not in the picker, only used by the maker itself
  led: { label: 'LED light', roughness: 0.5, glow: 3, white: true },
  paper: { label: 'Lamp shade', roughness: 0.9, pattern: 'cloth', bump: 0.3, glow: 0.85 },
  leaf: { label: 'Leaf', roughness: 0.5, both: true },
  soil: { label: 'Soil', pattern: 'stone', roughness: 1, bump: 1 },
  screen: { label: 'Screen', roughness: 0.12, metalness: 0.2 },
}

// The colour of a metal is how it looks in a room. What it reflects has to be
// lighter than that, because no room is white all around.
const polished = (color) => {
  const metal = new THREE.Color(color)
  const light = metal.r * 0.3 + metal.g * 0.6 + metal.b * 0.1
  metal.lerp(new THREE.Color('#ffffff'), light * 0.25).multiplyScalar(1.3)
  return metal.setRGB(...metal.toArray().map((value) => Math.min(1, value)))
}

// Builds the Three.js material for a part: { material: 'velvet', color: '#...' }
export const buildMaterial = ({ material, color }) => {
  const look = materials[material] || materials.paint
  // velvet and lacquer need the "physical" material, which is slower to draw,
  // so everything else uses the standard one
  const Kind = look.sheen || look.coat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial
  const built = new Kind({
    color: look.metalness === 1 ? polished(color) : color,
    roughness: look.roughness,
    metalness: look.metalness || 0,
    vertexColors: true, // the soft shadows between the parts (softShade.jsx)
  })

  if (look.pattern) {
    const { map, normalMap } = texture(look.pattern)
    built.map = map
    if (normalMap) {
      built.normalMap = normalMap
      built.normalScale.setScalar(look.bump)
    }
    if (look.holes) {
      // blending the edges of the holes looks softer than cutting them out;
      // alphaTest still stops the empty middles from hiding what is behind
      built.transparent = true
      built.alphaTest = 0.08
      built.side = THREE.DoubleSide
    }
  }
  if (look.sheen) {
    built.sheen = look.sheen
    built.sheenRoughness = 0.42
    built.sheenColor = new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.35)
  }
  if (look.coat) {
    built.clearcoat = look.coat
    built.clearcoatRoughness = 0.06
  }
  if (look.see) {
    built.transparent = true
    built.opacity = look.see
    built.depthWrite = false
  }
  if (look.glow) {
    built.emissive = new THREE.Color(color).lerp(new THREE.Color('#ffb45e'), look.white ? 0 : 0.45)
    built.emissiveIntensity = look.glow
  }
  if (look.both) built.side = THREE.DoubleSide
  built.name = look.label
  return built
}

// how many metres one repeat of a material's pattern covers
export const patternSize = (name) => sizes[materials[name]?.pattern] || [1, 1]

export default materials
