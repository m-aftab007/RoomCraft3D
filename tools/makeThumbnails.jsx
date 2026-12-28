// Makes the pictures of the catalogue. It runs in a hidden browser, and
// saveThumbnails.js writes the pictures to public/:
//   thumbnails/<item id>.webp       from the front, for the sidebar
//   thumbnails/top/<item id>.webp   from above, for the 2D plan
//   thumbnails/floors/<finish>.webp the pattern of a floor, for the 2D plan
//   landing/...                     see makeLanding.jsx
//
// Why pictures made in advance instead of drawing the models when they are
// needed: the 2D editor does not load Three.js or any model, so a live
// picture would download both just to show a small image.
//
// The pieces are built by the same code as in the 3D view, so a picture
// shows exactly what will be placed.

import furniture from '../src/data/furniture.jsx'
import { floorStyles } from '../src/data/finishes.jsx'
import pictureOf, { topOf } from '../src/three/pictureOf.jsx'
import { floorTile } from '../src/three/floors.jsx'
import makeLanding from './makeLanding.jsx'

// only: nothing for all of them; words like 'curtain' for the items with that
// in their id, handy while working on one of them; or 'landing' for those of
// the landing page. Returns { name: picture as a data URL }.
const makeThumbnails = async (only) => {
  if (only[0] === 'landing') return makeLanding(only.slice(1))
  const pictures = only.length ? {} : await makeLanding()

  for (const style of Object.keys(floorStyles)) pictures['thumbnails/floors/' + style] = floorTile(style)
  const all = furniture.flatMap((group) => group.items)
  const wrong = only.filter((word) => !all.some((item) => item.id.includes(word)))
  if (wrong.length) throw new Error(`No item is called ${wrong.join(' or ')}.`)
  for (const item of all.filter(({ id }) => !only.length || only.some((word) => id.includes(word)))) {
    const piece = { ...item, itemId: item.id }
    pictures['thumbnails/' + item.id] = await pictureOf(piece)
    pictures['thumbnails/top/' + item.id] = await topOf(piece)
  }
  return pictures
}

export default makeThumbnails
