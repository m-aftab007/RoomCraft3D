// What is on its way in a 3D view: a piece of furniture that flies to its new
// place, one that lands, one that goes, walls that grow. Each is a function
// that gets a number from 0 (the start) to 1 (arrived) with every picture.
//
// Used by the Room Designer (liveRoom.jsx) and by the editor (Scene3D.jsx).
// Whoever asked for less movement in the system settings gets none.

import dispose from './dispose.jsx'
import { doorsOf } from './doors.jsx'
import landPiece, { inOrder, piecesOf } from './landPiece.jsx'

// how long things take, in ms
const LAND = 560 // a piece, from the air to the floor
const TURN = 420 // a piece that only turns
const FLY = 850 // a piece on a long way
const LEAVE = 260 // a piece, until it is gone
const SWING = 650 // a door that opens or closes

export const easeOut = (t) => 1 - (1 - t) ** 3
export const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

const createMoves = (scene) => {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const moves = new Set()
  // The time on this clock is what counts. A picture that takes long to draw,
  // as the very first one does, holds it up, so nothing is missed.
  let clock = 0
  let last = 0

  const start = (length, step, { delay = 0, done } = {}) => {
    if (calm) {
      step(1)
      done?.()
      return null
    }
    step(0)
    if (!moves.size) last = performance.now()
    const move = { start: clock + delay, length, step, done }
    moves.add(move)
    return move
  }

  // takes everything one step further, true while something is under way
  const run = (now) => {
    clock += Math.min(50, Math.max(0, now - last))
    last = now
    for (const move of moves) {
      const t = Math.min(1, Math.max(0, (clock - move.start) / move.length))
      move.step(t)
      if (t < 1) continue
      moves.delete(move)
      move.done?.()
    }
    return moves.size > 0
  }

  // everything arrives at once
  const finish = () => {
    for (const move of moves) {
      move.step(1)
      move.done?.()
    }
    moves.clear()
  }
  // everything stops where it is (a piece that was leaving is gone)
  const clear = () => {
    for (const move of moves) move.done?.()
    moves.clear()
  }

  const land = (holder, delay) => {
    const home = holder.position.y
    start(LAND, (t) => landPiece(holder, home, t), { delay })
  }

  // to where the holder stands, from where the piece was before
  const fly = (holder, before) => {
    const from = before.position.clone()
    const to = holder.position.clone()
    const turn = holder.rotation.y
    const far = Math.hypot(to.x - from.x, to.z - from.z)
    // the short way round
    const by = Math.atan2(Math.sin(turn - before.rotation.y), Math.cos(turn - before.rotation.y))
    // (a slider makes many steps that are too small to fly)
    if (far < 0.05 && Math.abs(by) < 0.02 && Math.abs(to.y - from.y) < 0.05) return
    const arc = holder.userData.wallBlock || holder.userData.piece.height < 0.06 ? 0 : Math.min(0.8, far * 0.3)
    start(
      Math.min(FLY, TURN + far * 300),
      (t) => {
        const e = easeInOut(t)
        holder.position.lerpVectors(from, to, e)
        holder.position.y += Math.sin(Math.PI * e) * arc
        holder.rotation.y = turn - by * (1 - e)
      },
      { delay: Math.min(260, far * 60) },
    )
  }

  const leave = (holder) => {
    scene.add(holder) // out of the old room, which is thrown away
    const size = holder.scale.x
    start(LEAVE, (t) => holder.scale.setScalar(Math.max(0.001, size * (1 - easeOut(t)))), {
      done: () => {
        scene.remove(holder)
        dispose(holder)
      },
    })
  }

  // The furniture of a new room comes in, one piece after the other
  const arrive = (room, { delay = 0, gap = 85, longest = 1500 } = {}) => {
    for (const [i, holder] of inOrder(piecesOf(room)).entries()) land(holder, delay + Math.min(i * gap, longest))
  }

  // `room` takes the place of `old`: what was there already goes to its new
  // place, what is new lands, and what is gone shrinks away. What was still
  // on its way goes on from where it is now. placed is the id of a new piece
  // that was put down by hand: it stands there already.
  const follow = (old, room, placed) => {
    const stood = new Map(piecesOf(old).map((holder) => [holder.userData.pieceId, holder]))
    clear()
    let fresh = 0
    for (const holder of inOrder(piecesOf(room))) {
      const before = stood.get(holder.userData.pieceId)
      if (before) fly(holder, before)
      else if (holder.userData.pieceId !== placed) land(holder, 200 + fresh++ * 90)
      stood.delete(holder.userData.pieceId)
    }
    for (const holder of stood.values()) leave(holder)
    // a door swings from where it was to where it is now
    const doors = new Map(doorsOf(old).map((hinge) => [hinge.userData.door.id, hinge.rotation.y]))
    for (const hinge of doorsOf(room)) {
      const to = hinge.rotation.y
      const from = doors.get(hinge.userData.door.id) ?? to
      if (Math.abs(to - from) > 0.01) start(SWING, (t) => (hinge.rotation.y = from + (to - from) * easeInOut(t)))
    }
  }

  return { start, stop: (move) => moves.delete(move), clear, run, finish, arrive, follow }
}

export default createMoves
