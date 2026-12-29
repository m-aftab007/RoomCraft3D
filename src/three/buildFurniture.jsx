// Builds one piece of furniture for the 3D view.
//
// A piece is shown in one of three ways:
//   1. made by the furniture maker, if it has a recipe (or the catalogue
//      item does, see data/standardRecipes). That is ready at once.
//   2. as its GLTF model, if the catalogue names one
//   3. as a simple shape or a plain box, until its model has arrived or
//      when there is none

import * as THREE from 'three'
import catalogue from '../data/furniture.jsx'
import furnitureShapes from '../data/furnitureShapes.jsx'
import standardRecipes from '../data/standardRecipes.jsx'
import makePiece from '../maker/makePiece.jsx'
import { fitSize, isOnWall } from '../maker/recipe.jsx'
import types from '../maker/types.jsx'
import loadModel, { fitModel } from './loadModel.jsx'
import dispose from './dispose.jsx'
import recolour, { nameParts } from './recolour.jsx'
import { contactShade } from './softEdges.jsx'
import lampGlow from './lampGlow.jsx'
import { findWallAt } from '../canvas/geometry.jsx'

const plainBox = [{ at: [0, 0.5, 0], size: [1, 1, 1], color: '#b08968' }]

// Puts the parts of a simple shape together. Each part is given in
// fractions of the piece, so it is multiplied by the piece's real size here.
const buildShape = (piece) => {
  const shape = new THREE.Group()

  for (const part of furnitureShapes[piece.itemId] || plainBox) {
    const width = part.size[0] * piece.width
    const height = part.size[1] * piece.height
    const depth = part.size[2] * piece.depth

    const material = new THREE.MeshStandardMaterial({
      color: part.color,
      transparent: part.opacity !== undefined,
      opacity: part.opacity ?? 1,
      // a mirror is fully metal and perfectly smooth, everything else is matt
      metalness: part.shiny ? 1 : 0,
      roughness: part.shiny ? 0.05 : 0.8,
    })

    let mesh
    if (part.round) {
      // a cylinder one metre across, stretched to the part's width and depth
      mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, height, 24), material)
      mesh.scale.set(width, 1, depth)
    } else {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material)
    }

    mesh.position.set(
      part.at[0] * piece.width,
      part.at[1] * piece.height,
      part.at[2] * piece.depth
    )
    mesh.castShadow = part.opacity === undefined // glass casts no shadow
    mesh.receiveShadow = true
    shape.add(mesh)
  }

  return shape
}

// The recipe a piece is made from, or null for a piece with a model file
export const recipeOf = (piece) => {
  const recipe = piece.recipe || (piece.model ? null : standardRecipes[piece.itemId])
  return recipe && Object.hasOwn(types, recipe.type) ? recipe : null
}

// A made piece. The maker keeps what it built and hands out the same one
// again, so a copy goes into the room and its shapes are marked as shared:
// clearing a room must not throw them away (see dispose).
const buildMade = (recipe, piece) => {
  const model = makePiece(recipe, piece).clone()
  model.traverse((object) => {
    object.userData.shared = true
  })
  // the maker has smallest and largest sizes; a piece outside them is
  // stretched the last bit
  const real = fitSize(recipe.type, piece)
  const holder = new THREE.Group().add(model)
  holder.scale.set(piece.width / real.width, piece.height / real.height, piece.depth / real.depth)
  return holder
}

// a copy of a loaded model file, in the piece's size and colours
const buildLoaded = (template, piece) => {
  const model = fitModel(template, piece)
  nameParts(model)
  if (piece.colors) recolour(model, piece.colors)
  return model
}

// The model of a piece on its own, standing at the origin: for the Model
// Maker, the panel that changes a piece, and small pictures. A made piece is
// ready at once; for a model file this returns a promise.
export const modelOf = (piece) => {
  const sized = { ...piece, height: piece.height || 0.8 }
  const recipe = recipeOf(sized)
  if (recipe) return buildMade(recipe, sized)
  if (!piece.model) return buildShape(sized)
  return loadModel(piece.model).then((template) => buildLoaded(template, sized))
}

// The catalogue's own things with a lift are a clock and a picture
const hung = new Set(catalogue.flatMap((group) => group.items).filter((item) => item.lift).map((item) => item.id))

// Is it a thing for a wall: a picture, a clock, a curtain, an air conditioner?
export const hangsOnWall = (piece) => {
  const recipe = recipeOf(piece)
  return recipe ? isOnWall(recipe) : hung.has(piece.itemId)
}

// The wall a picture, clock or curtain hangs on, or null for anything that
// stands on its own. It is the one its back is closest to.
const wallBehind = (piece, walls) => {
  if (!hangsOnWall(piece)) return null
  return findWallAt(piece, walls, piece.depth / 2 + 0.35)?.wall || null
}

// room is the group the piece will live in, with the walls it stands
// between. onChange is called when the piece's model has arrived, so the
// picture can be made again.
const buildFurniture = (piece, room, walls, onChange) => {
  // pieces saved before heights existed get a sensible one
  const sized = { ...piece, height: piece.height || 0.8 }

  // The holder carries the piece's place in the room. Whatever is put
  // inside it only has to stand at the holder's own centre.
  const holder = new THREE.Group()
  holder.position.set(piece.x, piece.lift || 0, piece.y)
  holder.rotation.y = (-piece.rotation * Math.PI) / 180
  // lets a mouse click in 3D find out which piece it hit (selectControls),
  // and lets the selection box know the piece's size (selectionBox)
  holder.userData.pieceId = piece.id
  holder.userData.piece = sized

  const shade = contactShade(sized)
  if (shade) holder.add(shade)

  const recipe = recipeOf(sized)
  // what hangs on a wall goes away together with it (cutaway.jsx)
  const wall = wallBehind(sized, walls)
  if (wall) holder.userData.wallBlock = { wallId: wall.id, top: holder.position.y + Math.min(sized.height, 0.5), whole: true }

  if (recipe) {
    holder.add(buildMade(recipe, sized))
    const glow = lampGlow(recipe, sized)
    if (glow) holder.add(glow)
    return holder
  }

  const shape = buildShape(sized)
  holder.add(shape)

  if (piece.model) {
    // Loading takes a moment, so the model arrives later and takes the
    // shape's place. If loading fails the shape simply stays.
    loadModel(piece.model)
      .then((template) => {
        // the room may have been replaced while the model was on its way
        if (room.userData.disposed) return
        holder.remove(shape)
        dispose(shape)
        holder.add(buildLoaded(template, sized))
        onChange()
      })
      .catch(() => {})
  }

  return holder
}

export default buildFurniture
