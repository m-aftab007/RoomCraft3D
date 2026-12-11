// The floor plan as a PNG image, for the export (see export/exportZip).
//
// The image is not a copy of what is on screen. It is painted on a second,
// hidden canvas that is sized to fit the whole room, so the export always
// shows the complete plan whatever the zoom is, and without the selection
// colour or tool previews. It is always painted at twice the normal size
// (160 pixels per metre), so it is sharp for printing on any screen.
//
// It uses the theme that is on when Export is clicked, so a light editor
// gives a light picture and a dark editor a dark one.

import drawPlan from './drawPlan.jsx'
import { PIXELS_PER_METRE, getBounds } from './geometry.jsx'
import useThemeStore from '../store/useThemeStore.jsx'

const MARGIN = 1 // metres of empty space around the room
const SHARPNESS = 2
// On screen the light plan is see-through and the aurora shows behind it.
// A picture has no aurora, so it gets a plain light background instead.
const LIGHT_PAPER = '#f8fafc' // slate-50

// design: { walls, openings, furniture }. Returns a promise of a PNG Blob.
const planPng = ({ walls, openings, furniture }) => {
  const box = getBounds({ walls, furniture })
  const size = {
    width: (box.maxX - box.minX + MARGIN * 2) * PIXELS_PER_METRE,
    height: (box.maxY - box.minY + MARGIN * 2) * PIXELS_PER_METRE,
  }
  const center = { x: (box.minX + box.maxX) / 2, y: (box.minY + box.maxY) / 2 }

  const canvas = document.createElement('canvas')
  canvas.width = size.width * SHARPNESS
  canvas.height = size.height * SHARPNESS
  const theme = useThemeStore.getState().theme
  drawPlan(canvas.getContext('2d'), size, {
    walls, openings, furniture, zoom: 1, center, dpr: SHARPNESS,
    theme,
    background: theme === 'light' ? LIGHT_PAPER : null,
  })

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

export default planPng
