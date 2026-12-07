// A small picture of the 2D plan for the project's card on My Projects.
//
// It is drawn the same way as the PNG export (drawPlan on a hidden canvas),
// only into a fixed 480 × 300 box, with the zoom chosen so the whole room
// fits. WebP at medium quality keeps it to a few tens of kilobytes, small
// enough to store in the projects table as text.

import drawPlan from './drawPlan.jsx'
import { PIXELS_PER_METRE, getBounds } from './geometry.jsx'
import useRoomStore from '../store/useRoomStore.jsx'

const WIDTH = 480
const HEIGHT = 300
const MARGIN = 1 // metres of empty space around the room

const makeThumbnail = () => {
  const { walls, openings, furniture } = useRoomStore.getState()
  const box = getBounds({ walls, furniture })

  const roomWidth = (box.maxX - box.minX + MARGIN * 2) * PIXELS_PER_METRE
  const roomHeight = (box.maxY - box.minY + MARGIN * 2) * PIXELS_PER_METRE
  const zoom = Math.min(WIDTH / roomWidth, HEIGHT / roomHeight)
  const center = { x: (box.minX + box.maxX) / 2, y: (box.minY + box.maxY) / 2 }

  // drawPlan scales up for sharp screens, so the canvas is made that much bigger
  const dpr = window.devicePixelRatio || 1
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH * dpr
  canvas.height = HEIGHT * dpr
  drawPlan(canvas.getContext('2d'), { width: WIDTH, height: HEIGHT }, {
    walls,
    openings,
    furniture,
    zoom,
    center,
  })
  return canvas.toDataURL('image/webp', 0.7)
}

export default makeThumbnail
