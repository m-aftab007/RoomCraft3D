// Makes the pictures of the catalogue. It runs in a browser page
// (tools/thumbnails.html), and tools/saveThumbnails.js collects the pictures
// and writes them to public/thumbnails:
//   <item id>.webp       from the front, for the sidebar
//   top/<item id>.webp   from above, for the 2D plan
//   floors/<finish>.webp the pattern of a floor, for the 2D plan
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

const run = async () => {
  const pictures = {}
  for (const style of Object.keys(floorStyles)) pictures['floors/' + style] = floorTile(style)

  // `?only=curtain,vase` makes just the items with that in their id, handy
  // while working on one of them
  const only = new URLSearchParams(location.search).get('only')?.split(',')
  const all = furniture.flatMap((group) => group.items)
  const wrong = only?.filter((word) => !all.some((item) => item.id.includes(word)))
  if (wrong?.length) throw new Error(`no item is called ${wrong.join(' or ')}`)
  const items = all.filter((item) => !only || only.some((word) => item.id.includes(word)))
  for (const item of items) {
    document.title = item.name
    const piece = { ...item, itemId: item.id }
    pictures[item.id] = await pictureOf(piece)
    pictures['top/' + item.id] = await topOf(piece)
  }
  window.pictures = pictures
  document.title = 'done'
}

run().catch((error) => {
  document.title = 'error: ' + error.message
})
