// The ready-made colours offered for each kind of material. Any other colour
// can still be picked; these are the ones that look like a furniture shop.

const cloth = [
  ['Ivory', '#ece4d3'], ['Oatmeal', '#d3c4ab'], ['Camel', '#b5834f'], ['Cognac', '#8c4f2c'], ['Chocolate', '#4b3227'], ['Terracotta', '#b8603f'], ['Mustard', '#c8962e'],
  ['Rust red', '#8e2f28'], ['Blush', '#dfb3a9'], ['Plum', '#5c2f4c'], ['Navy', '#1f2f4d'], ['Blue', '#2f5f9e'], ['Mist blue', '#9db6c4'], ['Teal', '#1f6b6e'],
  ['Forest', '#2f5d50'], ['Olive', '#6d7044'], ['Sage', '#a3ad93'], ['Stone grey', '#8c9094'], ['Charcoal', '#3d4043'], ['Black', '#1f2022'],
]
const wood = [
  ['White oak', '#e0c8a2'], ['Oak', '#d2ab7c'], ['Teak', '#b17a48'], ['Sheesham', '#8c5434'], ['Walnut', '#8a5f41'], ['Mahogany', '#7c3f2b'], ['Wenge', '#4a362b'],
]
const paint = [
  ['White', '#f2f1ec'], ['Cream', '#e9dcc0'], ['Clay', '#c9a58c'], ['Sage', '#a3ad93'], ['Forest', '#31574a'], ['Dusty blue', '#8ea7b5'], ['Navy', '#263450'], ['Blush', '#dfb9ad'],
  ['Mustard', '#cc9c3a'], ['Red', '#9c2f2b'], ['Grey', '#9a9d9d'], ['Graphite', '#3a3d40'], ['Black', '#1f2022'],
]
const metal = [
  ['Brass', '#d6a85a'], ['Gold', '#e3bb62'], ['Copper', '#c07a55'], ['Bronze', '#7d5a3c'], ['Black', '#26272a'], ['Gunmetal', '#55585c'], ['Silver', '#e6e8ea'], ['White', '#f0efea'],
]
const marble = [['White', '#f3f1ec'], ['Cream', '#e6d9c2'], ['Green', '#5f7a69'], ['Black', '#34363a'], ['Rose', '#d9b7a8']]
const stone = [['Concrete', '#b9b2a6'], ['Sand', '#cdbb9b'], ['Slate', '#5f6468'], ['Terracotta', '#b8704f']]
const cane = [['Natural', '#d9b36c'], ['Honey', '#c79a5c'], ['Bleached', '#e6d5b0'], ['Dark', '#7a5434']]
const ceramic = [['White', '#f4f4f1'], ['Cream', '#e2d8c6'], ['Terracotta', '#b8704f'], ['Forest', '#2f5d50'], ['Blue', '#40648f'], ['Black', '#2a2b2d']]
const glass = [['Clear', '#dfe9e6'], ['Green', '#c3d9d0'], ['Smoke', '#8b8f90'], ['Amber', '#d9a55c']]
const paper = [['Warm white', '#f3dfbd'], ['White', '#fbf3e2'], ['Amber', '#ffcf8a'], ['Blush', '#f0c3ae']]
const leaf = [['Green', '#4f7f45'], ['Deep green', '#35603b'], ['Olive', '#76874a'], ['Dry', '#b09a5e']]

const palettes = {
  linen: cloth, velvet: cloth, boucle: cloth, cotton: cloth, leather: cloth, rug: cloth, art: cloth,
  wood, paint, gloss: paint, plastic: paint, metal, iron: metal, steel: metal, chrome: metal, marble, stone, ceramic, cane, wicker: cane, glass, paper, leaf,
}

export default palettes
