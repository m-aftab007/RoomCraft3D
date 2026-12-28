// From the shape of the 3D service to a finished model in the editor:
//
//   readShape    opens the file
//   cleanShape   repairs tears and folded triangles
//   findCamera   finds out from where the photo was taken
//   sortFaces    decides which colour every part of the surface has
//   joinShades   sees that light and shade are not two materials
//   guessLooks   decides what those colours are made of
//   dressShape   gives every part its material and soft shadows
//
// The result is written into a .glb file and opened like one the user chose,
// so the piece can be stretched, recoloured, saved and exported like all
// others. Everything here happens in the browser and takes a few seconds.

import * as THREE from 'three'
import types from '../maker/types.jsx'
import { importModel } from '../three/loadModel.jsx'
import { writeGlb } from '../three/exportGlb.jsx'
import cleanShape from './cleanShape.jsx'
import dressShape from './dressShape.jsx'
import findCamera from './findCamera.jsx'
import guessLooks from './guessLooks.jsx'
import joinShades from './joinShades.jsx'
import { groupColors } from './lab.jsx'
import readShape from './readShape.jsx'
import sortFaces from './sortFaces.jsx'

// lets the page draw between two steps, so it never seems to hang
const breathe = () => new Promise((done) => setTimeout(done, 20))

// bytes  the .glb file with the bare shape
// cut    the photo, from cutOut
// read   what the word reader made of the user's words (readWords)
// name   what the piece is called
// Returns { item, looks }: something for the editor, and what it is made of
const photoToModel = async ({ bytes, cut, read, name }) => {
  const renderer = new THREE.WebGLRenderer()
  try {
    const shape = cleanShape(await readShape(bytes))
    await breathe()
    const { view } = findCamera(renderer, shape, cut)
    await breathe()
    const { recipe, size } = read
    const colors = groupColors(cut.lab.filter((_, p) => cut.inside[p]))
    const { surface, groups } = joinShades(sortFaces({ renderer, shape, view, cut, groups: colors }), colors, recipe.type)
    await breathe()

    // It gets the usual height of its kind, or the size the user has said
    const usual = types[recipe.type].size
    const span = shape.boundingBox.getSize(new THREE.Vector3())
    const width = size.width !== usual[0] && size.width / span.x
    const height = (width || size.height / span.y) * span.y

    const looks = guessLooks({ cut, groups, surface, kind: recipe.type, said: recipe.parts })
    const piece = dressShape(shape, surface, looks, height)
    await breathe()
    const file = new File([await writeGlb(piece, name)], `${name}.glb`)
    piece.traverse(({ geometry }) => geometry?.dispose())
    // the id says what kind of furniture it is, for the planner (planner/kinds.jsx)
    return { item: { ...(await importModel(file)), id: `photo-${recipe.type}`, name }, looks }
  } finally {
    renderer.dispose()
    renderer.forceContextLoss()
  }
}

export default photoToModel
