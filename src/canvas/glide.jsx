// Furniture on the plan does not jump to a new place, it glides there. So the
// eye can follow what "Arrange", Undo or a turn did. (The 3D view has the
// same in three/moves.jsx.)

const LENGTH = 520 // ms
const NEAR = 0.05 // metres. A smaller step, from a slider for example, is made at once.

const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
// from one angle to another the short way round, in degrees
const turnBetween = (from, to) => ((((to - from) % 360) + 540) % 360) - 180

// Returns a function that is asked with every picture of the plan. It gets
// the furniture and whether something is being dragged (that follows the
// mouse), and returns the pieces where they are at this moment, and whether
// there is more to come.
const createGlide = () => {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let goal = null // the furniture it was asked for last
  let drawn = [] // and where its pieces were drawn
  let ways = new Map() // by id: how far a piece is from its place at the start
  let start = 0

  return (furniture, dragging) => {
    const now = performance.now()
    if (furniture !== goal) {
      const before = new Map(drawn.map((piece) => [piece.id, piece]))
      ways = new Map()
      for (const piece of dragging || calm ? [] : furniture) {
        const was = before.get(piece.id)
        if (!was) continue
        const way = { x: was.x - piece.x, y: was.y - piece.y, turn: turnBetween(piece.rotation, was.rotation) }
        if (Math.hypot(way.x, way.y) > NEAR || Math.abs(way.turn) > 1) ways.set(piece.id, way)
      }
      goal = furniture
      start = now
    }

    const left = ways.size ? 1 - easeInOut(Math.min(1, (now - start) / LENGTH)) : 0
    drawn = left
      ? furniture.map((piece) => {
          const way = ways.get(piece.id)
          return way ? { ...piece, x: piece.x + way.x * left, y: piece.y + way.y * left, rotation: piece.rotation + way.turn * left } : piece
        })
      : furniture
    return { pieces: drawn, gliding: left > 0 }
  }
}

export default createGlide
