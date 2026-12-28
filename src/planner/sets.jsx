// What normally stands in a room, and how large it should be there. Used when
// somebody only says "furnish my bedroom", and to give a size to everything
// that was named without one.

import { importance } from './kinds.jsx'

const times = (type, n) => Array(n).fill(type)

// room: { width, depth, area } in metres. windows is how many it has.
const typicalSet = (kind, { width, depth, area }, windows = 1) => {
  const least = Math.min(width, depth)
  const curtains = times('curtain', Math.max(1, windows))
  switch (kind) {
    case 'bedroom':
      return ['bed', ...times('bedside', least > 2.7 ? 2 : 1), 'wardrobe', 'rug', ...times('tablelamp', least > 2.7 ? 2 : 1), ...curtains, 'picture', 'fan', 'ac',
        ...(area > 12.5 ? ['dressing', 'plant'] : []), ...(area > 16 ? ['armchair', 'floorlamp'] : []), ...(area > 20 ? ['bench', 'tvunit', 'tv'] : [])]
    case 'kids':
      return ['bed', ...(area > 11 ? ['bed'] : []), 'bedside', 'wardrobe', 'desk', 'office', 'rug', ...curtains, 'fan', 'picture', ...(area > 12 ? ['shelf', 'basket'] : [])]
    case 'drawing':
      return ['sofa', ...(area > 17 ? ['sofa'] : []), 'armchair', 'armchair', 'coffee', 'rug', 'side', ...(area > 13 ? ['side', 'console', 'mirror'] : []), ...curtains, 'pendant', 'plant', 'picture', 'picture']
    case 'dining':
      return ['table', ...times('chair', area > 13 ? 6 : 4), 'pendant', 'rug', ...(area > 9.5 ? ['cabinet', 'mirror'] : []), ...curtains, 'vase', 'plant', 'picture']
    case 'kitchen':
      return ['fridge', 'sink', 'counter', 'stove', ...(Math.max(width, depth) > 3.5 || area > 8 ? ['counter'] : []), ...(area > 11 ? ['table', 'chair', 'chair'] : []), 'pendant']
    case 'bathroom':
      return ['toilet', 'basin', area > 6.4 ? 'bathtub' : 'shower', 'mirror', ...(area > 7 ? ['washer'] : []), ...(area > 5 ? ['basket'] : [])]
    case 'study':
      return ['desk', 'office', 'shelf', ...(area > 9 ? ['armchair', 'floorlamp'] : []), 'tablelamp', 'rug', ...curtains, 'fan', 'picture', 'plant', ...(area > 14 ? ['cabinet'] : [])]
    case 'studio':
      return ['bed', 'bedside', 'wardrobe', 'sofa', 'coffee', 'tvunit', 'tv', 'rug', ...(area > 20 ? ['table', 'chair', 'chair'] : []), ...(area > 24 ? ['desk', 'office'] : []), ...curtains, 'fan', 'ac', 'picture', 'tablelamp', 'plant']
    default:
      return ['sofa', 'coffee', 'tvunit', 'tv', 'rug', ...(area > 14 ? ['armchair'] : []), ...(area > 18 ? ['armchair'] : []), 'side', 'floorlamp', ...curtains, 'plant', 'picture', 'fan', ...(area > 17 ? ['shelf'] : [])]
  }
}

export default typicalSet

// [width, depth, height] for a piece nobody gave a size for. Left out sides
// keep the normal size of the type (see maker/types.jsx).
export const sizeFor = (type, { width, depth, area }, kind) => {
  const least = Math.min(width, depth)
  const pick = (...steps) => steps.find(([from]) => area >= from)?.[1] ?? steps.at(-1)[1]
  switch (type) {
    case 'bed':
      if (kind === 'kids') return [1.02, 2.0]
      return least >= 3.9 && area >= 17 ? [1.93, 2.12] : least >= 3 ? [1.63, 2.1] : least >= 2.6 ? [1.45, 2.05] : [1.05, 2.05]
    case 'sofa': return [kind === 'studio' ? 1.75 : pick([20, 2.3], [13, 2.1], [10, 1.8], [0, 1.55])]
    case 'coffee': return pick([16, [1.1, 0.6]], [0, [0.9, 0.52]])
    case 'table': return kind === 'kitchen' || kind === 'studio' ? [0.8, 0.8] : pick([13, [1.6, 0.9]], [0, [1.2, 0.8]])
    case 'wardrobe': return [kind === 'kids' ? 1.2 : pick([18, 2.3], [13, 1.8], [10, 1.5], [0, 1.2]), 0.6, kind === 'kids' ? 1.9 : 2.15]
    case 'desk': return pick([13, [1.3, 0.62]], [0, [1.1, 0.55]])
    case 'tvunit': return [pick([17, 1.8], [0, 1.5])]
    case 'tv': return pick([20, [1.45, undefined, 0.86]], [12, [1.24, undefined, 0.76]], [0, [1.0, undefined, 0.62]])
    case 'cabinet': case 'console': return [pick([14, type === 'cabinet' ? 1.5 : 1.2], [0, 1])]
    case 'shelf': case 'showcase': return [pick([14, 1], [0, 0.8])]
    case 'drawers': return [pick([14, 1], [0, 0.8])]
    case 'dressing': return [pick([16, 1.2], [12, 1], [0, 0.85])]
    case 'counter': case 'sink': return [pick([10, 1.2], [0, 1])]
    case 'bathtub': return [Math.min(1.7, least - 0.1)]
    case 'shower': return area < 4 ? [0.8, 0.8] : [0.9, 0.9]
    case 'plant': return pick([13, [0.6, 0.6, 1.4]], [0, [0.45, 0.45, 1.05]])
    case 'picture': return pick([12, [0.6, undefined, 0.8]], [0, [0.5, undefined, 0.65]])
    default: return []
  }
}

// The kind of room somebody means who only lists furniture
export const kindFrom = (types) => {
  const has = (...names) => names.some((name) => types.includes(name))
  const [sleeping, sitting, cooking] = [has('bed', 'bunk', 'charpai', 'dressing'), has('sofa'), has('stove', 'fridge', 'counter')]
  if (sleeping && (sitting || cooking)) return 'studio'
  if (sleeping) return has('bunk') || types.filter((type) => type === 'bed').length > 1 ? 'kids' : 'bedroom'
  if (cooking) return 'kitchen'
  if (has('toilet', 'basin', 'shower', 'bathtub')) return 'bathroom'
  if (sitting) return has('tv', 'tvunit') ? 'lounge' : 'drawing'
  if (has('table')) return 'dining'
  if (has('desk', 'office')) return 'study'
  if (has('armchair', 'lounge', 'tub', 'wingback', 'coffee', 'tv', 'tvunit')) return 'lounge'
  return null
}

// A normal size for a room nobody measured, in feet
export const normalSize = { bedroom: [13, 12], kids: [12, 11], lounge: [16, 14], drawing: [16, 13], dining: [13, 12], kitchen: [11, 10], bathroom: [8, 6], study: [11, 10], studio: [20, 15] }

// The least important things first: what to do without when a room is full
export const byImportance = (items) => [...items].sort((a, b) => (importance[a.type] ?? 40) - (importance[b.type] ?? 40))
