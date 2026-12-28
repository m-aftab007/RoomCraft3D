// The floor plan as a PNG image, for the export (see export/exportZip).
//
// The image is not a copy of what is on screen. It is painted on a second,
// hidden canvas that is sized to fit the whole room, so the export always
// shows the complete plan whatever the zoom is, and without the selection
// colour or tool previews. It is always painted at twice the editor's 100%
// size, so it is sharp for printing on any screen.
//
// It uses the theme that is on when Export is clicked, so a light editor
// gives a light picture and a dark editor a dark one.

import drawPlan, { paperColor } from './drawPlan.jsx'
import { allPictures, floorPicture, topPicture } from './planPictures.jsx'
import { PIXELS_PER_METRE, getBounds } from './geometry.jsx'
import useThemeStore from '../store/useThemeStore.jsx'
import { feet } from '../lib/units.jsx'

const MARGIN = feet(3) // empty space around the room
const SHARPNESS = 2

const nothing = () => {}

// design is the whole design. Returns a promise of a PNG Blob.
const planPng = async (design) => {
  const { walls, openings, furniture, floorColor } = design
  await allPictures(design)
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
    // on screen the plan is see-through over the editor's backdrop; a
    // picture needs a background of its own
    background: paperColor(theme),
    pictureOf: (piece) => topPicture(piece, nothing),
    floor: floorPicture(design, nothing),
    floorColor,
  })

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
}

export default planPng
