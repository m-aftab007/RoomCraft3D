// Styles: colours and materials that look good together.
//
// Somebody who asks for "a sofa, two armchairs and a rug" does not say that
// they should match. So everything that was not said comes from one of these
// tables: the wood of the table is the wood of the bed, and the cushions
// have a colour of the rug. What was said always wins.
//
// This file is only the tables, so a page can show the styles without
// loading the furniture maker. dress.jsx puts the clothes on.

import { floors } from '../data/finishes.jsx'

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
    name: 'Warm modern', words: 'warm modern, warm, cosy, cozy, homely, comfy, earthy, neutral, simple, sada',
    main: cloth('linen', '#cbbba0'), second: cloth('velvet', '#9a5238'), accent: '#9b5740', cover: '#e6dccb', curtain: cloth('linen', '#d9cbb3'), pot: '#d9cdb8',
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
    main: cloth('velvet', '#7a2430'), second: cloth('velvet', '#ab8a4e'), accent: '#bd9c5c', cover: '#f0e6d2', curtain: cloth('velvet', '#8c2f35'), pot: '#b8704f',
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
    name: 'Fresh blue', words: 'fresh blue, fresh, coastal, beach, blue and white, sea, ocean, summer, calm, relaxing, peaceful, cool',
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
