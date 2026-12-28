// How a piece of furniture comes into a room: it falls to the floor and gives
// way a little when it hits it. What hangs or lies flat grows in its place
// instead. Used by the Room Designer (liveRoom.jsx) and by the landing page
// (storyRoom.jsx).

// a little too large, then back
const pop = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2

// The piece at the moment t, from 0 (not there yet) to 1 (standing). home is
// the height it stands at.
const landPiece = (holder, home, t) => {
  const { height, lift = 0 } = holder.userData.piece
  if (height < 0.06 || holder.userData.wallBlock || lift > 1) {
    holder.scale.setScalar(Math.max(0.001, t < 1 ? pop(t) : 1))
    return
  }
  const fall = Math.min(1, t / 0.72)
  const hit = Math.max(0, (t - 0.72) / 0.28)
  holder.position.y = home + (1 - fall * fall) * 1.3
  const size = t === 0 ? 0.001 : Math.min(1, 0.6 + fall * 0.55)
  holder.scale.set(size, size * (1 - Math.sin(hit * Math.PI) * 0.06), size)
}

export default landPiece

// The furniture of a room, as built by buildRoom
export const piecesOf = (room) => (room ? room.children.filter((child) => child.userData.pieceId) : [])

// The order they land in: from the floor up, flat things and large pieces
// first, what stands on them last
export const inOrder = (holders) =>
  [...holders].sort((a, b) => {
    const [one, two] = [a.userData.piece, b.userData.piece]
    return (one.lift || 0) - (two.lift || 0) || (one.height < 0.06 ? 0 : 1) - (two.height < 0.06 ? 0 : 1) || two.width * two.depth - one.width * one.depth
  })
