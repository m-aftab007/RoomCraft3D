// Styles: colours and materials that look good together.
//
// Somebody who asks for "a sofa, two armchairs and a rug" does not say that
// they should match. So everything that was not said comes from one of these
// tables: the wood of the table is the wood of the bed, and the cushions
// have a colour of the rug. What was said always wins.

import { floors } from '../data/finishes.jsx'
import { shortRecipe } from '../maker/recipe.jsx'

const cloth = (material, color) => ({ material, color })
const wood = (color) => ({ material: 'wood', color })
const paint = (color) => ({ material: 'paint', color })
const marble = (color = '#f3f1ec') => ({ material: 'marble', color })
const BRASS = { material: 'metal', color: '#d6a85a' }
const BLACK = { material: 'iron', color: '#26272a' }
const STEEL = { material: 'chrome', color: '#e6e8ea' }

// main     the sofa and the headboard      wood    all wood
// second   armchairs and dining chairs     metal   legs, handles, lamps
// accent   pillows, throws, poufs          top     table tops
// boxes    [body, doors] of cupboards      rug     [pattern, three colours]
const styles = {
  warm: {
    name: 'Warm modern', words: 'warm, cosy, cozy, homely, comfy, earthy, neutral, simple, sada',
    main: cloth('linen', '#cbbba0'), second: cloth('velvet', '#b0633f'), accent: '#b8603f', cover: '#e6dccb', curtain: cloth('linen', '#d9cbb3'), pot: '#d9cdb8',
    wood: '#8a5f41', metal: BRASS, top: wood('#8a5f41'), boxes: [wood('#8a5f41'), wood('#8a5f41')], rug: ['persian', '#8f3b2a', '#ead9b8', '#2f4a4f'], art: ['hills', '#d98c5f', '#2f4d44'],
    wall: '#efe6d8', floor: 'Light Oak', front: 'fluted', handles: 'knob', kitchen: '#7d8b72',
    options: { sofa: { arms: 'round' }, bed: { head: 'channels' }, coffee: { shape: 'soft' }, table: { shape: 'soft' }, chair: { back: 'padded' } },
  },
  modern: {
    name: 'Modern', words: 'modern, contemporary, new style, naya, trendy, stylish, urban, sleek',
    main: cloth('linen', '#7f868a'), second: cloth('leather', '#8c4f2c'), accent: '#c8922f', cover: '#dfe1e0', curtain: cloth('linen', '#c4c6c4'), pot: '#3d4043',
    wood: '#6f4c35', metal: BLACK, top: wood('#6f4c35'), boxes: [paint('#e9e7e1'), wood('#6f4c35')], rug: ['border', '#bcb8ae', '#3d4043', '#c8922f'], art: ['shapes', '#c8922f', '#2b3a44'],
    wall: '#f3f1ec', floor: 'Oak Herringbone', front: 'flat', handles: 'long', kitchen: '#3d4a4a',
    options: { sofa: { arms: 'track', legs: 'metal' }, armchair: { arms: 'slim', legs: 'metal' }, bed: { head: 'panel', legs: 'metal' }, coffee: { base: 'frame' }, table: { base: 'frame' }, chair: { legs: 'metal' }, tvunit: { legs: 'none' } },
  },
  scandi: {
    name: 'Scandinavian', words: 'scandinavian, scandi, nordic, minimal, minimalist, japandi, light and airy, airy, bright, clean, muji, japanese',
    main: cloth('boucle', '#ece6d8'), second: cloth('linen', '#a3ad93'), accent: '#9aad92', cover: '#f1efe9', curtain: cloth('linen', '#f1efe9'), pot: '#f1efe9',
    wood: '#d6b184', metal: { material: 'iron', color: '#3a3b3d' }, top: wood('#d6b184'), boxes: [paint('#f2f1ec'), wood('#d6b184')], rug: ['diamonds', '#ece4d4', '#8b8478', '#9aad92'], art: ['shapes', '#9aad92', '#d9b48a'],
    wall: '#f5f3ee', floor: 'Light Oak', front: 'flat', handles: 'none', kitchen: '#e4e3dc',
    options: { sofa: { arms: 'slim', legs: 'tapered' }, armchair: { arms: 'slim' }, bed: { head: 'wood' }, coffee: { shape: 'round', legs: 'tapered' }, table: { shape: 'soft', legs: 'tapered' }, chair: { back: 'spindle', seat: 'wood' }, floorlamp: { style: 'tripod' } },
  },
  luxury: {
    name: 'Luxury', words: 'luxury, luxurious, premium, expensive, shahana, royal, rich, elegant, glam, glamorous, grand, five star, hotel',
    main: cloth('velvet', '#1f5b4c'), second: cloth('velvet', '#c9b48c'), accent: '#d9c08a', cover: '#efe8da', curtain: cloth('velvet', '#2f5d50'), pot: '#2f4d44',
    wood: '#4f3527', metal: BRASS, top: marble(), boxes: [wood('#4f3527'), wood('#4f3527')], rug: ['persian', '#22473f', '#e6d3a5', '#8a6a34'], art: ['shapes', '#c39a45', '#1f3d36'],
    wall: '#e9e0cf', floor: 'Marble', front: 'fluted', handles: 'long', kitchen: '#24483f',
    options: { sofa: { arms: 'round', back: 'tufted', legs: 'metal' }, armchair: { legs: 'metal' }, bed: { head: 'tufted' }, coffee: { shape: 'round', base: 'drum' }, table: { shape: 'oval', base: 'drum' }, chair: { back: 'tufted' }, side: { base: 'drum' } },
  },
  classic: {
    name: 'Classic', words: 'classic, classical, traditional, pakistani, desi, chinioti, bridal, shaadi, vintage, antique, old, purana, heritage, mughal, victorian, wooden style',
    main: cloth('velvet', '#7a2430'), second: cloth('velvet', '#c8a24a'), accent: '#d9b45c', cover: '#f0e6d2', curtain: cloth('velvet', '#8c2f35'), pot: '#b8704f',
    wood: '#6a3c24', metal: BRASS, top: wood('#6a3c24'), boxes: [wood('#6a3c24'), wood('#6a3c24')], rug: ['persian', '#7d1f24', '#ead2a0', '#22304f'], art: ['hills', '#b8763f', '#3a4a3a'],
    wall: '#f0e4cb', floor: 'Walnut', front: 'shaker', handles: 'knob', kitchen: '#7c5237',
    options: { sofa: { arms: 'rolled', legs: 'fancy' }, armchair: { arms: 'rolled', legs: 'fancy' }, bed: { head: 'carved' }, coffee: { legs: 'fancy' }, table: { legs: 'fancy' }, chair: { back: 'cross' }, wardrobe: { cornice: 'yes' } },
  },
  industrial: {
    name: 'Industrial', words: 'industrial, loft, rustic, factory, raw, masculine',
    main: cloth('leather', '#7d4628'), second: cloth('leather', '#3a3533'), accent: '#6b7275', cover: '#c9c7c1', curtain: cloth('linen', '#8b8e8d'), pot: '#4b4e50',
    wood: '#7a5133', metal: BLACK, top: wood('#7a5133'), boxes: [{ material: 'iron', color: '#33363a' }, wood('#7a5133')], rug: ['kilim', '#5b5f61', '#d8cfbd', '#9a4f2c'], art: ['shapes', '#9a4f2c', '#33363a'],
    wall: '#d5d2cb', floor: 'Concrete', front: 'flat', handles: 'bar', kitchen: '#33363a',
    options: { sofa: { arms: 'track', legs: 'metal' }, bed: { head: 'slats' }, coffee: { base: 'frame', shelf: 'yes' }, table: { base: 'trestle' }, chair: { legs: 'metal' }, floorlamp: { style: 'tripod' }, pendant: { style: 'cage' } },
  },
  boho: {
    name: 'Boho', words: 'boho, bohemian, tropical, natural, organic, rattan style, jungle, plants everywhere, garden',
    main: cloth('linen', '#e6dcc7'), second: cloth('linen', '#c9764a'), accent: '#c8922f', cover: '#f1e8d8', curtain: cloth('cotton', '#f0e8da'), pot: '#b8704f',
    wood: '#b98a57', metal: BRASS, top: wood('#b98a57'), boxes: [wood('#b98a57'), wood('#b98a57')], rug: ['kilim', '#b8603f', '#f0e4cb', '#5f7a55'], art: ['hills', '#c9764a', '#5f7a55'],
    wall: '#f3ebdd', floor: 'Light Oak', front: 'cane', handles: 'knob', kitchen: '#8a9a78',
    options: { sofa: { arms: 'slim' }, bed: { head: 'cane' }, coffee: { shape: 'round' }, table: { shape: 'round' }, chair: { back: 'cane' }, lounge: { back: 'cane' } },
  },
  fresh: {
    name: 'Fresh blue', words: 'fresh, coastal, beach, blue and white, sea, ocean, summer, calm, relaxing, peaceful, cool',
    main: cloth('linen', '#e9e5da'), second: cloth('linen', '#5d86a3'), accent: '#2f5f8a', cover: '#e8eef1', curtain: cloth('linen', '#dfe7ea'), pot: '#40648f',
    wood: '#cfa877', metal: STEEL, top: wood('#cfa877'), boxes: [paint('#f2f1ec'), paint('#dfe6e8')], rug: ['stripes', '#dfe5e6', '#5d86a3', '#2f5f8a'], art: ['hills', '#7fa6bd', '#2f5f8a'],
    wall: '#e6eef0', floor: 'Light Oak', front: 'shaker', handles: 'knob', kitchen: '#8ea7b5',
    options: { sofa: { arms: 'rolled' }, bed: { head: 'panel' }, table: { shape: 'rect' }, chair: { back: 'cross' } },
  },
}

export default styles
export const styleFloor = (style) => floors.find((floor) => floor.name === styles[style].floor)
export const styleOrder = Object.keys(styles)

const phrases = Object.entries(styles).flatMap(([id, { words }]) => words.split(',').map((word) => [word.trim(), id])).sort((a, b) => b[0].length - a[0].length)
export const readStyle = (text) => phrases.find(([word]) => new RegExp(`\\b${word}\\b`).test(text))?.[1] || null

// What a kind of furniture looks like in a style, as a short recipe
const looks = {
  sofa: (s) => ({ options: { pillows: 2 }, parts: { body: s.main, pillows: cloth('linen', s.accent), legs: s.options.sofa?.legs === 'metal' ? s.metal : wood(s.wood) } }),
  armchair: (s) => ({ parts: { body: s.second, legs: s.options.armchair?.legs === 'metal' ? s.metal : wood(s.wood) } }),
  tub: (s) => ({ parts: { body: s.second, legs: wood(s.wood) } }),
  wingback: (s) => ({ parts: { body: s.second, legs: wood(s.wood) } }),
  lounge: (s) => ({ parts: { frame: wood(s.wood), seat: cloth('linen', s.second.color) } }),
  chair: (s) => ({ parts: { seat: s.second, frame: s.options.chair?.legs === 'metal' ? s.metal : wood(s.wood) } }),
  rocking: (s) => ({ parts: { frame: wood(s.wood) } }),
  stool: (s) => ({ parts: { seat: s.second, frame: wood(s.wood) } }),
  pouf: (s) => ({ parts: { body: cloth('boucle', s.accent) } }),
  bench: (s) => ({ parts: { body: s.second, legs: wood(s.wood) } }),
  bed: (s) => ({ parts: { head: s.main, frame: wood(s.wood), legs: wood(s.wood), cover: cloth('cotton', s.cover), throw: cloth('boucle', s.accent) } }),
  charpai: (s) => ({ parts: { frame: wood(s.wood) } }),
  table: (s) => ({ parts: { top: s.top, base: s.options.table?.base === 'frame' || s.options.table?.base === 'trestle' ? s.metal : wood(s.wood) } }),
  coffee: (s) => ({ parts: { top: s.top, base: s.options.coffee?.base === 'frame' ? s.metal : wood(s.wood) } }),
  side: (s) => ({ parts: { top: s.top, base: wood(s.wood) } }),
  console: (s) => ({ parts: { top: s.top, base: s.metal } }),
  desk: (s) => ({ options: { base: s.metal.material === 'iron' ? 'frame' : 'legs' }, parts: { top: wood(s.wood), base: s.metal.material === 'iron' ? s.metal : wood(s.wood), handles: s.metal } }),
  rack: (s) => ({ parts: { body: wood(s.wood), legs: s.metal } }),
  floorlamp: (s) => ({ parts: { base: s.metal } }),
  tablelamp: (s) => ({ parts: { base: { material: 'ceramic', color: s.accent } } }),
  pendant: (s) => ({ parts: { base: s.metal } }),
  fan: (s) => ({ parts: { blades: wood(s.wood) } }),
  rug: (s) => ({ options: { pattern: s.rug[0] }, parts: { rug: { material: 'rug', color: s.rug[1], color2: s.rug[2], color3: s.rug[3] } } }),
  mirror: (s) => ({ parts: { frame: s.metal } }),
  curtain: (s) => ({ parts: { cloth: s.curtain, rod: s.metal } }),
  picture: (s) => ({ options: { art: s.art[0] }, parts: { art: { material: 'art', color: s.art[1], color2: s.art[2] }, frame: wood(s.wood) } }),
  clock: (s) => ({ parts: { case: wood(s.wood) } }),
  plant: (s) => ({ parts: { pot: { material: 'ceramic', color: s.pot } } }),
  vase: (s) => ({ parts: { pot: { material: 'ceramic', color: s.pot } } }),
  counter: (s) => ({ options: { front: s.front === 'cane' ? 'shaker' : s.front }, parts: { fronts: paint(s.kitchen), top: marble(), handles: s.metal } }),
  basin: (s) => ({ parts: { fronts: wood(s.wood) } }),
}
const box = (s) => ({ options: { front: s.front, handles: s.handles }, parts: { body: s.boxes[0], fronts: s.boxes[1], handles: s.metal, legs: wood(s.wood) } })
for (const type of ['wardrobe', 'cabinet', 'drawers', 'shelf', 'showcase', 'tvunit', 'bedside']) looks[type] = box

// said is the recipe that came out of the user's words, if there were any
export const dress = (type, style, said) => {
  const s = styles[style] || styles.warm
  const look = looks[type]?.(s) || {}
  const own = said ? shortRecipe(said) : { type }
  return {
    type,
    options: { ...s.options[type], ...look.options, ...own.options },
    parts: { ...look.parts, ...own.parts },
  }
}
