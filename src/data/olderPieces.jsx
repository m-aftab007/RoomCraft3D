// A few catalogue models stood backwards or sideways in their files, and got
// a turn that puts them right (see furniture.jsx). A room saved before that
// has these pieces without the turn. They get it here, and are rotated the
// other way by as much, so that the saved room still looks as it was left.
import furniture from './furniture.jsx'

const items = new Map(furniture.flatMap((category) => category.items).map((item) => [item.id, item]))

const withTurn = (piece) => {
  const item = items.get(piece.itemId)
  if (piece.turn !== undefined || !item?.turn || piece.model !== item.model) return piece
  // a model that is only slightly askew (the tub chair) just gets straightened
  const quarters = Math.round(item.turn / 90)
  const sideways = Math.abs(quarters) % 2 === 1
  return {
    ...piece,
    turn: item.turn,
    rotation: ((piece.rotation || 0) + quarters * 90 + 360) % 360,
    width: sideways ? piece.depth : piece.width,
    depth: sideways ? piece.width : piece.depth,
  }
}

const olderPieces = (pieces = []) => pieces.map(withTurn)

export default olderPieces
