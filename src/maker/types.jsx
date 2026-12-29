// Every kind of furniture the maker can build.
//
//   label    its name
//   size     normal width, depth and height in metres
//   limits   smallest and largest [width, depth, height]
//   parts    what it is made of. The first part is the main one, which "make
//            it blue" changes. kinds lists the materials a part can have.
//            follows: looks like that other part until it gets a look of its
//            own. joins: takes part when the whole piece is meant, so an oak
//            table has oak legs, but a table with an oak top has not.
//   options  the choices of its design, the first choice is the normal one
//   counts   options that are a number: [smallest, normal, largest]
//   sizes    choices that come with a size of their own: { 'corner=yes': {...} }
//   lift     how high above the floor it hangs or stands (a lamp on a table)
//   hangs    true for things on the ceiling
//   has      other kinds that are part of it: "a dressing table with a mirror
//            and a stool" is one piece and not three
//   onWall   true for things that are always fixed to a wall
//   fit      true if the finished model is stretched to fill its size exactly;
//            the others are built at the right size and may have something
//            sticking out, like the tap of a washbasin
//   make     the function in build/ that puts it together
//
// The Model Maker page draws its buttons from this table and the word reader
// (readWords.jsx) checks it, so a new kind of furniture only needs an entry
// here and its words in words.jsx.

import buildSofa, { buildPouf, buildTub, buildWingback } from './build/sofa.jsx'
import buildChair, { buildLounge, buildOfficeChair, buildStool } from './build/chair.jsx'
import buildBed, { buildBunk, buildCharpai } from './build/bed.jsx'
import buildTable, { buildDesk } from './build/table.jsx'
import buildStorage, { buildRack } from './build/storage.jsx'
import buildDressing from './build/dressing.jsx'
import { buildFan, buildFloorLamp, buildPendant, buildTableLamp } from './build/lamp.jsx'
import { buildCeilingLight, buildSwitchboard, buildTubeLight, buildWallLight } from './build/electric.jsx'
import buildPlant, { buildVase } from './build/plant.jsx'
import { buildAc, buildBasket, buildClock, buildCurtain, buildMirror, buildPicture, buildRug, buildTv } from './build/decor.jsx'
import { buildCounter, buildFridge, buildStove, buildWasher } from './build/kitchen.jsx'
import { buildBasin, buildBathtub, buildShower, buildToilet } from './build/bath.jsx'

const FABRICS = ['linen', 'velvet', 'boucle', 'cotton', 'leather']
const WOODS = ['wood', 'paint', 'gloss']
const METALS = ['metal', 'iron', 'chrome', 'steel']
const HARD = [...WOODS, ...METALS]
const PLATES = ['plastic', ...HARD] // lights and switches

// short ways to write the parts that come back again and again
const cloth = (label, color, material = 'linen') => ({ label, material, color, kinds: FABRICS })
const wood = (label, color = '#a8794f') => ({ label, material: 'wood', color, kinds: HARD })
const metal = (label, color = '#d6a85a', material = 'metal') => ({ label, material, color, kinds: HARD })
const caned = { label: 'Cane', material: 'cane', color: '#d9b36c', kinds: ['cane', 'wicker', 'linen', 'leather'] }
const led = (color) => ({ label: 'Light', material: 'led', color, kinds: ['led'] })
// parts nobody chooses: books, screens, soil
const fixed = (material, color) => ({ material, color, hidden: true })
const books = {
  bookA: fixed('plastic', '#7d3b32'), bookB: fixed('plastic', '#d8cdb8'), bookC: fixed('plastic', '#2f4a52'), bookD: fixed('plastic', '#b58a4a'),
  vase: fixed('ceramic', '#e7e0d2'), glass: fixed('glass', '#dfe9e6'), mirror: fixed('mirror', '#eef1f2'), cane: fixed('cane', '#d9b36c'),
}

const sofaLegs = { tapered: 'Tapered', metal: 'Thin metal', block: 'Block', fancy: 'Turned', curved: 'Curved', none: 'Hidden' }
const fronts = { flat: 'Plain', shaker: 'Framed', fluted: 'Fluted', cane: 'Cane', louvre: 'Louvre', glass: 'Glass' }
const handles = { bar: 'Bar', knob: 'Knob', cup: 'Cup', long: 'Edge', none: 'None' }
const boxLegs = { plinth: 'Plinth', tapered: 'Tapered', metal: 'Thin metal', block: 'Block', none: 'None' }
const shapes = { rect: 'Straight', soft: 'Soft corners', round: 'Round', oval: 'Oval' }
const bases = { legs: 'Four legs', pedestal: 'Pedestal', trestle: 'Trestle', cross: 'Crossed', frame: 'Steel frame', drum: 'Fluted drum' }
const tableLegs = { tapered: 'Tapered', block: 'Square', fancy: 'Turned', hairpin: 'Hairpin', metal: 'Thin metal' }
const sofaParts = { body: cloth('Cover', '#8c9aa0'), legs: wood('Legs', '#8a5f41'), pillows: cloth('Pillows', '#e2d6c0') }

const storage = (label, size, limits, options, counts, extra = {}) => ({
  label, size, limits, make: buildStorage,
  parts: { body: wood('Frame'), fronts: { ...wood('Doors'), follows: 'body' }, handles: metal('Handles'), legs: wood('Legs', '#7b5236'), ...books },
  options, counts, ...extra,
})

const types = {
  sofa: {
    label: 'Sofa', size: [2.1, 0.92, 0.84], limits: [[1.2, 0.75, 0.62], [4.6, 2.4, 1.15]], make: buildSofa, parts: sofaParts,
    options: { arms: { track: 'Square', round: 'Round', rolled: 'Rolled', slim: 'Slim', none: 'None' }, back: { cushions: 'Cushions', tight: 'Smooth', tufted: 'Buttoned' }, legs: sofaLegs, chaise: { none: 'Straight', left: 'Chaise left', right: 'Chaise right' } },
    counts: { pillows: [0, 2, 4] }, sizes: { 'chaise=left': { width: 2.5, depth: 1.55 }, 'chaise=right': { width: 2.5, depth: 1.55 } },
  },
  armchair: {
    label: 'Armchair', size: [0.88, 0.88, 0.86], limits: [[0.7, 0.68, 0.62], [1.3, 1.2, 1.2]], make: buildSofa, parts: sofaParts,
    options: { arms: { track: 'Square', round: 'Round', rolled: 'Rolled', slim: 'Slim' }, back: { cushions: 'Cushions', tight: 'Smooth', tufted: 'Buttoned' }, legs: sofaLegs, chaise: { none: 'None' } },
    counts: { pillows: [0, 0, 1] },
  },
  tub: {
    label: 'Tub chair', size: [0.78, 0.76, 0.78], limits: [[0.62, 0.6, 0.6], [1.1, 1.1, 1.05]], make: buildTub, parts: sofaParts,
    options: { legs: sofaLegs }, counts: { pillows: [0, 0, 1] },
  },
  wingback: {
    label: 'Wingback chair', size: [0.8, 0.84, 1.08], limits: [[0.68, 0.72, 0.9], [1.1, 1.1, 1.35]], make: buildWingback, parts: sofaParts,
    options: { back: { tufted: 'Buttoned', tight: 'Smooth' }, legs: sofaLegs }, counts: { pillows: [0, 0, 1] },
  },
  lounge: {
    label: 'Wooden armchair', size: [0.72, 0.8, 0.84], limits: [[0.58, 0.62, 0.68], [1.0, 1.05, 1.1]], make: buildLounge,
    parts: { frame: wood('Frame', '#9a6440'), seat: cloth('Cushions', '#c9764a'), cane: caned },
    options: { seat: { padded: 'Cushion', cane: 'Cane' }, back: { padded: 'Cushion', cane: 'Cane', ladder: 'Ladder', spindle: 'Spindles' } },
  },
  chair: {
    label: 'Chair', size: [0.48, 0.56, 0.9], limits: [[0.38, 0.42, 0.74], [0.75, 0.75, 1.3]], make: buildChair,
    parts: { seat: cloth('Seat', '#7d9186'), frame: wood('Frame', '#8a5f41'), cane: caned },
    options: { back: { padded: 'Padded', tufted: 'Buttoned', ladder: 'Ladder', slats: 'Slats', spindle: 'Spindles', cross: 'Crossed', cane: 'Cane' }, seat: { padded: 'Padded', wood: 'Wood', cane: 'Cane' }, arms: { no: 'No arms', yes: 'Arms' }, legs: { tapered: 'Wood', metal: 'Metal' } },
  },
  rocking: {
    label: 'Rocking chair', size: [0.62, 0.74, 1.02], limits: [[0.5, 0.6, 0.85], [0.8, 0.95, 1.25]], make: buildChair, fit: true,
    parts: { frame: wood('Frame', '#8a5f41'), seat: cloth('Seat', '#c9bda6'), cane: caned },
    options: { back: { spindle: 'Spindles', ladder: 'Ladder', slats: 'Slats', cane: 'Cane', padded: 'Padded' }, seat: { wood: 'Wood', padded: 'Padded', cane: 'Cane' }, arms: { yes: 'Arms' }, rockers: { yes: 'Rockers' } },
  },
  office: {
    label: 'Office chair', size: [0.64, 0.64, 1.0], limits: [[0.52, 0.52, 0.85], [0.8, 0.8, 1.35]], make: buildOfficeChair,
    parts: { seat: cloth('Seat', '#3b4147'), legs: metal('Foot', '#c9ced1', 'steel'), wheels: fixed('plastic', '#1d1f21') },
    options: { arms: { yes: 'Arms', no: 'No arms' } },
  },
  stool: {
    label: 'Stool', size: [0.38, 0.38, 0.46], limits: [[0.28, 0.28, 0.32], [0.6, 0.6, 0.95]], make: buildStool,
    parts: { seat: cloth('Seat', '#8a5030', 'leather'), frame: wood('Frame', '#8a5f41'), cane: caned },
    options: { seat: { padded: 'Padded', wood: 'Wood', cane: 'Cane' }, shape: { round: 'Round', rect: 'Square' }, legs: { tapered: 'Wood', metal: 'Metal' } },
  },
  pouf: {
    label: 'Pouf', size: [0.6, 0.6, 0.42], limits: [[0.35, 0.35, 0.25], [1.4, 1.2, 0.6]], make: buildPouf, parts: { body: cloth('Cover', '#c79a68', 'velvet'), legs: wood('Legs', '#8a5f41') },
    options: { shape: { round: 'Round', rect: 'Square' }, back: { tight: 'Smooth', tufted: 'Buttoned' }, legs: { none: 'Hidden', tapered: 'Tapered', metal: 'Thin metal', ball: 'Ball' } },
  },
  bench: {
    label: 'Bench', size: [1.2, 0.42, 0.46], limits: [[0.7, 0.3, 0.35], [2.2, 0.7, 0.6]], make: buildPouf, parts: { body: cloth('Cover', '#a58d74'), legs: wood('Legs', '#8a5f41') },
    options: { shape: { rect: 'Straight' }, back: { tight: 'Smooth', tufted: 'Buttoned' }, legs: { tapered: 'Tapered', metal: 'Thin metal', block: 'Block' } },
  },

  bed: {
    label: 'Bed', size: [1.63, 2.1, 1.12], limits: [[0.85, 1.7, 0.7], [2.4, 2.5, 1.9]], make: buildBed, long: 'depth',
    parts: {
      head: { ...cloth('Headboard', '#8e9a8f'), kinds: FABRICS }, frame: wood('Wood', '#9a6440'), cover: { label: 'Duvet', material: 'cotton', color: '#8fa399', kinds: ['cotton', 'linen', 'velvet'] },
      sheet: { label: 'Sheets', material: 'cotton', color: '#f4f1ea', kinds: ['cotton', 'linen'] }, fold: { ...fixed('cotton', '#f4f1ea'), follows: 'sheet' },
      throw: { label: 'Throw', material: 'boucle', color: '#c98a4b', kinds: FABRICS }, legs: { ...wood('Legs', '#7b5236'), joins: 'frame' }, cane: fixed('cane', '#d9b36c'),
    },
    options: { head: { panel: 'Padded', channels: 'Channels', tufted: 'Buttoned', wood: 'Wood', slats: 'Slats', cane: 'Cane', carved: 'Carved', none: 'None' }, legs: { tapered: 'Tapered', block: 'Block', metal: 'Thin metal', none: 'Hidden' }, throw: { yes: 'With throw', no: 'No throw' } }, sizes: { 'head=none': { height: 0.7 }, 'head=carved': { height: 1.4 } },
  },
  bunk: {
    label: 'Bunk bed', size: [1.02, 2.02, 1.68], limits: [[0.85, 1.7, 1.45], [1.5, 2.2, 2.1]], make: buildBunk, long: 'depth',
    parts: { frame: { ...wood('Frame', '#eef0ec'), material: 'paint' }, cover: { label: 'Duvet', material: 'cotton', color: '#6f92a8', kinds: ['cotton', 'linen'] }, sheet: fixed('cotton', '#f4f1ea'), fold: fixed('cotton', '#f4f1ea') },
    options: {},
  },
  charpai: {
    label: 'Charpai', size: [1.05, 1.9, 0.46], limits: [[0.8, 1.5, 0.36], [1.6, 2.3, 0.62]], make: buildCharpai, long: 'depth',
    parts: { frame: wood('Frame', '#8c5434'), sheet: { label: 'Weave', material: 'cotton', color: '#efe6d2', kinds: ['cotton', 'linen'] }, throw: { label: 'Pattern', material: 'cotton', color: '#b2382f', kinds: ['cotton', 'linen'] } },
    options: {},
  },

  table: {
    label: 'Dining table', size: [1.6, 0.9, 0.76], limits: [[0.6, 0.6, 0.6], [3.6, 1.6, 1.1]], make: buildTable,
    parts: { top: { ...wood('Top', '#a8794f'), kinds: [...WOODS, 'marble', 'stone', 'glass', ...METALS] }, base: { ...wood('Base', '#a8794f'), joins: 'top' } },
    options: { shape: shapes, base: bases, legs: tableLegs }, sizes: { 'shape=round': { width: 1.1, depth: 1.1 } },
  },
  coffee: {
    label: 'Coffee table', size: [1.1, 0.6, 0.42], limits: [[0.45, 0.4, 0.25], [2.0, 1.4, 0.6]], make: buildTable,
    parts: { top: { ...wood('Top', '#a8794f'), kinds: [...WOODS, 'marble', 'stone', 'glass', ...METALS] }, base: { ...wood('Base', '#8a5f41'), joins: 'top' } },
    options: { shape: shapes, base: bases, legs: tableLegs, shelf: { no: 'No shelf', yes: 'With shelf' } }, sizes: { 'shape=round': { width: 0.85, depth: 0.85 } },
  },
  side: {
    label: 'Side table', size: [0.46, 0.46, 0.54], limits: [[0.28, 0.28, 0.35], [0.8, 0.8, 0.8]], make: buildTable,
    parts: { top: { ...wood('Top', '#a8794f'), kinds: [...WOODS, 'marble', 'stone', 'glass', ...METALS] }, base: { ...wood('Base', '#8a5f41'), joins: 'top' } },
    options: { shape: { round: 'Round', rect: 'Square', soft: 'Soft corners' }, base: bases, legs: tableLegs, shelf: { no: 'No shelf', yes: 'With shelf' } },
  },
  console: {
    label: 'Console table', size: [1.2, 0.36, 0.8], limits: [[0.6, 0.24, 0.65], [2.2, 0.55, 1.0]], make: buildTable,
    parts: { top: { ...wood('Top', '#a8794f'), kinds: [...WOODS, 'marble', 'stone', 'glass', ...METALS] }, base: { ...wood('Base', '#8a5f41'), joins: 'top' } },
    options: { shape: { rect: 'Straight', soft: 'Soft corners' }, base: { frame: 'Steel frame', legs: 'Four legs', drum: 'Fluted drum' }, legs: tableLegs, shelf: { no: 'No shelf', yes: 'With shelf' } },
  },
  desk: {
    label: 'Desk', size: [1.3, 0.62, 0.76], limits: [[0.75, 0.45, 0.65], [2.4, 1.9, 0.95]], make: buildDesk,
    parts: { top: wood('Top', '#b17a48'), base: metal('Legs', '#26272a', 'iron'), fronts: { ...wood('Drawers', '#f0efea'), material: 'paint' }, body: { ...fixed('paint', '#f0efea'), follows: 'fronts' }, handles: metal('Handles'), screen: fixed('screen', '#0d1012'), case: fixed('plastic', '#2a2d30') },
    options: { base: { legs: 'Four legs', frame: 'Steel frame', panel: 'Side panels' }, legs: { block: 'Square', tapered: 'Tapered', hairpin: 'Hairpin' }, drawers: { right: 'Right', left: 'Left', both: 'Both', none: 'None' }, monitor: { no: 'Empty', yes: 'With computer' }, corner: { no: 'Straight', yes: 'Corner' }, handles }, sizes: { 'corner=yes': { width: 1.5, depth: 1.4 } },
  },

  wardrobe: storage('Wardrobe', [1.6, 0.6, 2.15], [[0.7, 0.4, 1.5], [4.2, 0.8, 3.0]], { front: fronts, handles, legs: { plinth: 'Plinth', none: 'None' }, mirror: { no: 'No mirror', yes: 'With mirror' }, cornice: { no: 'Plain top', yes: 'Classic top' }, layout: { wardrobe: 'Wardrobe' } }, { doors: [1, 3, 8], drawers: [0, 0, 3] }),
  cabinet: storage('Sideboard', [1.5, 0.42, 0.8], [[0.5, 0.28, 0.5], [3.0, 0.7, 2.4]], { front: fronts, handles: { knob: 'Knob', bar: 'Bar', cup: 'Cup', long: 'Edge', none: 'None' }, legs: { tapered: 'Tapered', plinth: 'Plinth', metal: 'Thin metal', block: 'Block' }, layout: { cabinet: 'Cabinet' } }, { doors: [1, 2, 6], drawers: [0, 3, 5] }),
  drawers: storage('Chest of drawers', [0.9, 0.45, 0.95], [[0.4, 0.3, 0.45], [2.0, 0.65, 1.5]], { front: { flat: 'Plain', shaker: 'Framed', fluted: 'Fluted' }, handles: { bar: 'Bar', knob: 'Knob', cup: 'Cup', long: 'Edge', none: 'None' }, legs: boxLegs, layout: { drawers: 'Drawers' } }, { drawers: [2, 4, 8] }),
  dressing: {
    label: 'Dressing table', size: [1.1, 0.46, 1.45], limits: [[0.7, 0.36, 1.15], [1.9, 0.65, 2.0]], make: buildDressing, has: ['mirror', 'stool'],
    parts: {
      body: wood('Frame', '#8a5f41'), fronts: { ...wood('Drawers', '#8a5f41'), follows: 'body' }, handles: metal('Handles'), frame: { ...metal('Mirror frame'), follows: 'handles' }, legs: wood('Legs', '#7b5236'),
      seat: cloth('Stool', '#d8c7ae', 'velvet'), mirror: fixed('mirror', '#eef1f2'), bulbs: fixed('paper', '#ffe6bd'), glass: fixed('glass', '#d9b98c'),
    },
    options: {
      style: { knee: 'Knee space', slim: 'Slim table', chest: 'All drawers' }, shape: { arch: 'Arched', round: 'Round', rect: 'Straight', triple: 'Three parts' }, front: { flat: 'Plain', shaker: 'Framed', fluted: 'Fluted' },
      handles: { knob: 'Knob', bar: 'Bar', cup: 'Cup', long: 'Edge', none: 'None' }, legs: { tapered: 'Tapered', metal: 'Thin metal', block: 'Block', fancy: 'Turned', plinth: 'Plinth' }, stool: { yes: 'With stool', no: 'No stool' }, lights: { no: 'No lights', yes: 'With bulbs' },
    },
  },
  shelf: storage('Bookshelf', [1.0, 0.32, 1.85], [[0.35, 0.2, 0.6], [3.6, 0.55, 2.8]], { front: fronts, handles, legs: boxLegs, filled: { yes: 'With books', no: 'Empty' }, layout: { shelf: 'Shelves' } }, { shelves: [2, 5, 8], doors: [0, 0, 1] }),
  showcase: storage('Showcase', [1.0, 0.42, 1.9], [[0.5, 0.3, 1.0], [2.4, 0.6, 2.4]], { front: { glass: 'Glass' }, handles: { knob: 'Knob', bar: 'Bar', long: 'Edge', none: 'None' }, legs: boxLegs, layout: { cabinet: 'Showcase' } }, { doors: [1, 2, 4], drawers: [0, 0, 0] }),
  tvunit: storage('TV unit', [1.8, 0.4, 0.5], [[0.9, 0.28, 0.3], [3.4, 0.6, 0.8]], { front: fronts, handles: { none: 'None', knob: 'Knob', bar: 'Bar', long: 'Edge' }, legs: { metal: 'Thin metal', tapered: 'Tapered', plinth: 'Plinth', none: 'Wall hung' }, layout: { tv: 'TV unit' } }, { shelves: [0, 1, 2] }),
  bedside: storage('Bedside table', [0.48, 0.42, 0.54], [[0.3, 0.28, 0.35], [0.8, 0.6, 0.8]], { front: { flat: 'Plain', shaker: 'Framed', fluted: 'Fluted' }, handles: { knob: 'Knob', bar: 'Bar', cup: 'Cup', none: 'None' }, legs: { tapered: 'Tapered', metal: 'Thin metal', plinth: 'Plinth' }, layout: { bedside: 'Bedside' } }, { drawers: [1, 1, 3], shelves: [0, 1, 1] }),
  rack: {
    label: 'Open rack', size: [0.9, 0.38, 1.7], limits: [[0.4, 0.25, 0.6], [2.4, 0.7, 2.6]], make: buildRack,
    parts: { body: wood('Shelves', '#a8794f'), legs: metal('Frame', '#26272a', 'iron'), ...books },
    options: { filled: { yes: 'With books', no: 'Empty' } }, counts: { shelves: [2, 4, 7] },
  },

  floorlamp: {
    label: 'Floor lamp', size: [0.46, 0.46, 1.55], limits: [[0.28, 0.28, 1.1], [1.8, 0.7, 2.2]], make: buildFloorLamp,
    parts: { shade: { label: 'Shade', material: 'paper', color: '#f3dfbd', kinds: ['paper'] }, base: metal('Stand') }, options: { style: { straight: 'Straight', tripod: 'Tripod', arc: 'Arc' } }, sizes: { 'style=arc': { width: 1.3, depth: 0.36, height: 1.9 } },
  },
  tablelamp: {
    label: 'Table lamp', size: [0.34, 0.34, 0.54], limits: [[0.18, 0.18, 0.28], [0.6, 0.6, 0.9]], make: buildTableLamp, lift: 0.54,
    parts: { shade: { label: 'Shade', material: 'paper', color: '#f3dfbd', kinds: ['paper'] }, base: { ...metal('Foot', '#2f5d50', 'ceramic'), kinds: ['ceramic', 'marble', ...HARD] } }, options: { style: { vase: 'Vase', column: 'Column' } },
  },
  pendant: {
    label: 'Hanging lamp', size: [0.45, 0.45, 1.0], limits: [[0.2, 0.2, 0.4], [1.1, 1.1, 1.8]], make: buildPendant, hangs: true,
    parts: { base: metal('Metal'), shade: { label: 'Light', material: 'paper', color: '#ffe3b3', kinds: ['paper'] } }, options: { style: { dome: 'Dome', globe: 'Globe', cage: 'Cage' } },
  },
  fan: {
    label: 'Ceiling fan', size: [1.3, 1.3, 0.45], limits: [[0.9, 0.9, 0.3], [1.6, 1.6, 0.9]], make: buildFan, hangs: true, fit: true,
    parts: { blades: wood('Blades', '#7b5236'), base: metal('Motor', '#3b3430', 'iron') }, options: {},
  },
  ceilinglight: {
    label: 'Ceiling light', size: [0.34, 0.34, 0.05], limits: [[0.08, 0.08, 0.04], [0.9, 0.9, 0.25]], make: buildCeilingLight, hangs: true,
    parts: { base: { label: 'Body', material: 'plastic', color: '#f4f4f1', kinds: PLATES }, shade: led('#fff3df'), ring: metal('Ring', '#cfae74') },
    options: { style: { round: 'Round', square: 'Square', spot: 'Spot', ring: 'Ring' } }, sizes: { 'style=square': { width: 0.32, depth: 0.32 }, 'style=spot': { width: 0.1, depth: 0.1, height: 0.12 }, 'style=ring': { width: 0.56, depth: 0.56, height: 0.12 } },
  },
  tubelight: {
    label: 'Tube light', size: [1.2, 0.06, 0.055], limits: [[0.5, 0.045, 0.04], [1.6, 0.12, 0.12]], make: buildTubeLight, onWall: true, lift: 2.3,
    parts: { base: { label: 'Body', material: 'plastic', color: '#f4f4f1', kinds: PLATES }, shade: led('#f3f8ff'), ring: metal('Ends', '#c9ccce', 'steel') },
    options: { style: { batten: 'LED batten', tube: 'Round tube' } }, sizes: { 'style=tube': { depth: 0.08, height: 0.075 } },
  },
  walllight: {
    label: 'Wall light', size: [0.11, 0.14, 0.24], limits: [[0.07, 0.09, 0.12], [0.3, 0.36, 0.5]], make: buildWallLight, onWall: true, lift: 1.75,
    parts: { base: metal('Body', '#3a3532', 'iron'), shade: led('#ffe2b0'), ring: metal('Rings', '#cfae74') },
    options: { style: { updown: 'Up and down', globe: 'Globe', bulb: 'Bulb holder' } }, sizes: { 'style=globe': { width: 0.16, depth: 0.22, height: 0.26 }, 'style=bulb': { width: 0.085, depth: 0.16, height: 0.17, lift: 2.15 } },
  },
  switchboard: {
    label: 'Switchboard', size: [0.235, 0.032, 0.155], limits: [[0.07, 0.028, 0.07], [0.5, 0.12, 0.4]], make: buildSwitchboard, onWall: true, lift: 1.15,
    parts: {
      plate: { label: 'Plate', material: 'gloss', color: '#f6f5f1', kinds: PLATES }, keys: { label: 'Switches', material: 'plastic', color: '#fbfaf7', kinds: PLATES }, trim: metal('Edge', '#cfae74'),
      holes: fixed('plastic', '#24272b'), lamp: fixed('led', '#ff7a3d'), main: fixed('plastic', '#b8402f'), glass: fixed('glass', '#39424a'),
    },
    options: { layout: { wide: 'Large, with fan knob', small: 'Small, with USB', light: 'Light switch', power: 'Power socket', breakers: 'Breaker box' } },
    sizes: { 'layout=small': { width: 0.13, height: 0.14 }, 'layout=light': { width: 0.085, height: 0.13 }, 'layout=power': { width: 0.15, height: 0.09 }, 'layout=breakers': { width: 0.36, height: 0.26, depth: 0.09, lift: 1.5 } },
  },

  rug: {
    label: 'Rug', size: [2.3, 1.6, 0.012], limits: [[0.6, 0.45, 0.01], [5, 4, 0.03]], make: buildRug,
    parts: { rug: { label: 'Rug', material: 'rug', color: '#8c2f2a', color2: '#ead9b8', color3: '#26405c', kinds: ['rug'] }, fringe: { label: 'Fringe', material: 'cotton', color: '#eadfc8', kinds: ['cotton'] } },
    options: { pattern: { persian: 'Persian', plain: 'Plain', border: 'Border', diamonds: 'Moroccan', stripes: 'Stripes', checker: 'Checked', kilim: 'Kilim', jute: 'Jute', shaggy: 'Shaggy' }, shape: { rect: 'Straight', round: 'Round', oval: 'Oval' }, fringe: { yes: 'Fringe', no: 'No fringe' } }, sizes: { 'shape=round': { width: 1.7, depth: 1.7 } },
  },
  mirror: {
    label: 'Mirror', size: [0.8, 0.28, 1.7], limits: [[0.25, 0.04, 0.3], [2.4, 0.5, 2.3]], make: buildMirror,
    parts: { frame: metal('Frame'), mirror: fixed('mirror', '#eef1f2') }, options: { shape: { arch: 'Arched', rect: 'Straight', round: 'Round' }, standing: { yes: 'Standing', no: 'On the wall' } },
    sizes: { 'shape=round': { width: 0.8, height: 0.8 }, 'standing=no': { depth: 0.05, lift: 0.9 } },
  },
  curtain: {
    label: 'Curtains', size: [1.8, 0.14, 2.5], limits: [[0.8, 0.1, 1.2], [5, 0.3, 3.05]], make: buildCurtain, fit: true, onWall: true, lift: 0.02,
    parts: { cloth: cloth('Cloth', '#c9bda6'), rod: metal('Rod') }, options: { open: { yes: 'Open', no: 'Closed' } },
  },
  tv: {
    label: 'TV', size: [1.24, 0.24, 0.76], limits: [[0.6, 0.06, 0.4], [2.2, 0.4, 1.35]], make: buildTv, lift: 0.5, sizes: { 'standing=no': { depth: 0.06, lift: 1.05 } },
    parts: { case: fixed('plastic', '#1a1c1e'), screen: fixed('screen', '#0a0d10') }, options: { standing: { yes: 'On its feet', no: 'On the wall' } },
  },
  picture: {
    label: 'Picture', size: [0.7, 0.04, 0.9], limits: [[0.2, 0.03, 0.2], [2, 0.08, 1.8]], make: buildPicture, lift: 1.25, onWall: true,
    parts: { art: { label: 'Picture', material: 'art', color: '#d98c5f', color2: '#2f4d44', kinds: ['art'] }, frame: wood('Frame', '#c79a68'), mount: fixed('paint', '#f6f3ec') }, options: { art: { hills: 'Hills', shapes: 'Shapes' } },
  },
  clock: {
    label: 'Clock', size: [0.34, 0.05, 0.34], limits: [[0.18, 0.03, 0.18], [0.9, 0.1, 0.9]], make: buildClock, lift: 1.8, onWall: true,
    parts: { case: wood('Case', '#8a5f41'), face: { label: 'Face', material: 'paint', color: '#f6f3ec', kinds: WOODS }, hands: metal('Hands', '#26272a', 'iron') }, options: {},
  },
  ac: {
    label: 'Air conditioner', size: [0.85, 0.22, 0.3], limits: [[0.65, 0.18, 0.24], [1.2, 0.3, 0.4]], make: buildAc, lift: 2.3, onWall: true,
    parts: { case: { label: 'Case', material: 'plastic', color: '#f4f5f3', kinds: ['plastic', 'gloss'] }, vent: fixed('plastic', '#6d7276') }, options: {},
  },
  plant: {
    label: 'Plant', size: [0.6, 0.6, 1.3], limits: [[0.14, 0.14, 0.22], [1.6, 1.6, 2.6]], make: buildPlant, fit: true,
    parts: { pot: { label: 'Pot', material: 'ceramic', color: '#e2d8c6', kinds: ['ceramic', 'stone', 'wicker', 'marble', ...METALS] }, leaves: { label: 'Leaves', material: 'leaf', color: '#4f7f45', kinds: ['leaf'] }, soil: fixed('soil', '#4b3a2c'), stems: fixed('leaf', '#6b7a45') },
    options: { style: { fig: 'Fiddle leaf', monstera: 'Monstera', palm: 'Palm', snake: 'Snake plant' }, pot: { straight: 'Straight pot', round: 'Round pot' } },
  },
  vase: {
    label: 'Vase', size: [0.34, 0.34, 0.6], limits: [[0.14, 0.14, 0.24], [0.8, 0.8, 1.4]], make: buildVase, fit: true, lift: 0.42,
    parts: { pot: { label: 'Vase', material: 'ceramic', color: '#e2d8c6', kinds: ['ceramic', 'stone', 'glass', 'marble', ...METALS] }, leaves: { label: 'Leaves', material: 'leaf', color: '#6f8a5c', kinds: ['leaf'] }, stems: fixed('leaf', '#6b5a3c') }, options: {},
  },
  basket: {
    label: 'Basket', size: [0.42, 0.42, 0.4], limits: [[0.2, 0.2, 0.18], [0.8, 0.8, 0.8]], make: buildBasket, fit: true,
    parts: { body: { label: 'Weave', material: 'wicker', color: '#c9a36b', kinds: ['wicker'] } }, options: {},
  },

  fridge: {
    label: 'Fridge', size: [0.72, 0.7, 1.8], limits: [[0.5, 0.5, 0.8], [1.2, 0.9, 2.1]], make: buildFridge,
    parts: { body: { label: 'Doors', material: 'steel', color: '#d5d8da', kinds: ['steel', 'gloss', 'paint', 'iron'] }, case: fixed('iron', '#7d8286'), handles: metal('Handles', '#e6e8ea', 'chrome'), vent: fixed('plastic', '#1c1e20') }, options: { style: { single: 'One door', double: 'Two doors' } },
  },
  stove: {
    label: 'Cooker', size: [0.6, 0.6, 0.92], limits: [[0.5, 0.5, 0.8], [1.2, 0.75, 1.0]], make: buildStove,
    parts: { steel: metal('Front', '#d5d8da', 'steel'), body: { label: 'Sides', material: 'paint', color: '#f2f1ec', kinds: ['paint', 'steel', 'iron'] }, screen: fixed('screen', '#0f1214'), iron: fixed('iron', '#26272a') }, options: {},
  },
  counter: {
    label: 'Kitchen counter', size: [1.5, 0.6, 0.9], limits: [[0.4, 0.45, 0.75], [4.5, 0.95, 1.1]], make: buildCounter,
    parts: { fronts: { ...wood('Doors', '#6d8478'), material: 'paint' }, top: { label: 'Worktop', material: 'marble', color: '#f3f1ec', kinds: ['marble', 'stone', ...HARD] }, handles: metal('Handles'), body: fixed('paint', '#f2f1ec'), steel: fixed('steel', '#d5d8da'), cane: fixed('cane', '#d9b36c'), glass: fixed('glass', '#dfe9e6'), mirror: fixed('mirror', '#eef1f2') },
    options: { front: { shaker: 'Framed', flat: 'Plain', fluted: 'Fluted' }, handles, sink: { no: 'No sink', yes: 'With sink' } }, counts: { drawers: [0, 1, 6] },
  },
  washer: {
    label: 'Washing machine', size: [0.6, 0.6, 0.85], limits: [[0.45, 0.45, 0.7], [0.75, 0.8, 1.1]], make: buildWasher,
    parts: { body: { label: 'Case', material: 'gloss', color: '#f2f3f1', kinds: ['gloss', 'paint', 'steel'] }, steel: fixed('chrome', '#e6e8ea'), screen: fixed('screen', '#14181b') }, options: {},
  },
  toilet: {
    label: 'Toilet', size: [0.38, 0.68, 0.78], limits: [[0.32, 0.55, 0.65], [0.5, 0.85, 0.95]], make: buildToilet,
    parts: { body: { label: 'Ceramic', material: 'ceramic', color: '#f4f4f1', kinds: ['ceramic'] }, handles: metal('Button', '#e6e8ea', 'chrome') }, options: {},
  },
  basin: {
    label: 'Washbasin', size: [0.56, 0.46, 0.85], limits: [[0.35, 0.3, 0.7], [1.2, 0.6, 1.0]], make: buildBasin,
    parts: { body: { label: 'Ceramic', material: 'ceramic', color: '#f4f4f1', kinds: ['ceramic', 'marble', 'stone'] }, handles: metal('Tap', '#e6e8ea', 'chrome'), fronts: wood('Cabinet') }, options: { stand: { column: 'Column', cabinet: 'Cabinet' } },
  },
  bathtub: {
    label: 'Bathtub', size: [1.7, 0.78, 0.56], limits: [[1.2, 0.6, 0.45], [2.1, 1.1, 0.75]], make: buildBathtub,
    parts: { body: { label: 'Tub', material: 'ceramic', color: '#f4f4f1', kinds: ['ceramic', 'stone', 'metal'] }, handles: metal('Tap', '#e6e8ea', 'chrome'), water: fixed('glass', '#9fd3d6') }, options: {},
  },
  shower: {
    label: 'Shower', size: [0.9, 0.9, 2.05], limits: [[0.7, 0.7, 1.8], [1.6, 1.4, 2.4]], make: buildShower,
    parts: { handles: metal('Metal', '#e6e8ea', 'chrome'), body: fixed('ceramic', '#f4f4f1'), glass: fixed('glass', '#dfe9e6') }, options: {},
  },
}

export default types
