// A small 3D picture of the room for the project's card on My Projects.
//
// It is taken from the same angle the 3D view opens with (placeCamera), on
// a see-through background, so the card's own colour shows behind the room
// in both themes. The picture-taking itself is shared with the export, see
// renderRoom.
//
// WebP at medium quality keeps the picture to a few tens of kilobytes, small
// enough to store in the projects table as text.
//
// It returns null for a room with nothing in it: the card then shows its
// "empty project" message instead of a picture of nothing.

import renderRoom from './renderRoom.jsx'
import { placeCamera } from './stage.jsx'

const makeThumbnail = async (design) => {
  if (design.walls.length === 0 && design.furniture.length === 0) return null

  return renderRoom(design, {
    width: 480,
    height: 300,
    // sharp on high resolution screens, but never more than twice the size
    pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    aim: (camera, view) => placeCamera(camera, view),
    cutaway: true, // the room is seen from the front, with nothing in the way
    steps: 32,
    capture: (canvas) => canvas.toDataURL('image/webp', 0.7),
  })
}

export default makeThumbnail
