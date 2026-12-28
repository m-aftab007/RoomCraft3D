// The ready-made wall colours and floors offered in the 3D view.
//
// A floor is a colour and a finish. The patterns of the finishes are made in
// three/floors.jsx; this file only holds words and numbers, so the 2D editor
// can use it without loading Three.js.

export const wallColors = [
  { name: 'Warm White', color: '#e7e0d6' },
  { name: 'Pure White', color: '#f8fafc' },
  { name: 'Beige', color: '#d6c3a5' },
  { name: 'Sage Green', color: '#a3b18a' },
  { name: 'Deep Green', color: '#4f6b5c' },
  { name: 'Sky Blue', color: '#a7c4d9' },
  { name: 'Grey', color: '#9ca3af' },
  { name: 'Blush', color: '#dcb9a8' },
  { name: 'Terracotta', color: '#c2775a' },
  { name: 'Navy', color: '#3b4a6b' },
]

export const floors = [
  { name: 'Light Oak', color: '#b98b5e', style: 'boards' },
  { name: 'Walnut', color: '#6b4a33', style: 'boards' },
  { name: 'Oak Herringbone', color: '#c39a6b', style: 'herringbone' },
  { name: 'Grey Tile', color: '#9ca3af', style: 'tiles' },
  { name: 'White Tile', color: '#eceae4', style: 'tiles' },
  { name: 'Marble', color: '#e5e7eb', style: 'marble' },
  { name: 'Dark Slate', color: '#374151', style: 'tiles' },
  { name: 'Concrete', color: '#b5b2ab', style: 'concrete' },
  { name: 'Wool Carpet', color: '#cfc4b1', style: 'carpet' },
]

export const floorStyles = {
  boards: 'Boards',
  herringbone: 'Herringbone',
  tiles: 'Tiles',
  marble: 'Marble',
  concrete: 'Concrete',
  carpet: 'Carpet',
}

// Designs saved before floors had a finish only know a colour. The colours
// that were called tile, marble and slate get the finish they were named after.
const oldColors = { '#9ca3af': 'tiles', '#e5e7eb': 'marble', '#374151': 'tiles' }

export const floorStyleOf = ({ floorStyle, floorColor }) =>
  Object.hasOwn(floorStyles, floorStyle ?? '') ? floorStyle : oldColors[floorColor] || 'boards'
