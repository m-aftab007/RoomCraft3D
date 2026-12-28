// The feet that sofas, cabinets, beds and tables stand on.
//
// Adds one leg at every given [x, z]. The legs lean a little outwards when
// the style asks for it, always away from the middle of the piece.

import { bar, board, disc, fancyLeg, taperedLeg, tube } from '../shapes.jsx'

const addLegs = (kit, part, style, height, places, thick = 0.045) => {
  if (height <= 0.01 || style === 'none') return
  for (const [x, z] of places) {
    const [sx, sz] = [Math.sign(x), Math.sign(z)]
    if (style === 'tapered') {
      kit.add(part, taperedLeg(height + 0.01, thick / 2, thick / 3.4), { at: [x, 0, z], turn: [-sz * 5, 0, sx * 5] })
    } else if (style === 'fancy') {
      kit.add(part, fancyLeg(height, thick * 0.62), { at: [x, 0, z] })
    } else if (style === 'metal') {
      kit.add(part, taperedLeg(height, 0.011, 0.008), { at: [x, 0, z] })
      kit.add(part, disc(0.024, 0.006), { at: [x, height - 0.006, z] })
    } else if (style === 'hairpin') {
      // one bent steel rod, up and down again
      const spread = Math.min(0.07, height * 0.18)
      const [ox, oz] = [x + sx * 0.02, z + sz * 0.02]
      kit.add(part, tube([[x - sx * spread, height, z], [ox - sx * 0.008, 0.012, oz - sz * 0.004], [ox, 0.006, oz], [ox - sx * 0.004, 0.012, oz - sz * 0.008], [x, height, z - sz * spread]], 0.011))
    } else if (style === 'ball') {
      kit.add(part, taperedLeg(height, thick * 0.55, thick * 0.55), { at: [x, 0, z] })
    } else if (style === 'curved') {
      // a sabre leg, bending outwards at the foot
      kit.add(part, bar([[x + sx * 0.03, 0, z + sz * 0.05], [x + sx * 0.006, height * 0.4, z + sz * 0.014], [x, height, z]], [thick * 0.62, thick], [thick * 0.62, thick]))
    } else {
      kit.add(part, board(thick, height, thick, 0.004), { at: [x, height / 2, z] })
    }
  }
}

// The four corners of a footprint, moved inwards by `inset`, with extra legs
// in between when it is long
export const corners = (width, depth, inset = 0.07, longest = 1.7) => {
  const [x, z] = [width / 2 - inset, depth / 2 - inset]
  const places = [[-x, -z], [x, -z], [-x, z], [x, z]]
  if (width > longest) places.push([0, -z], [0, z])
  return places
}

export default addLegs
