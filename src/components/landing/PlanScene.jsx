// The scene for homeowners in the small editor window (EditorPreview.jsx):
// a sofa is dragged from the library into the living room, first over a
// chair, where it does not fit, and then to the wall, where it does.
//
// This is not a film. It is the editor's own plan (canvas/drawPlan.jsx), only
// moved by a script instead of a hand. So the red colour and the distances
// around the sofa are worked out while it moves, as in the app.

import { useCallback, useRef, useState } from 'react'
import drawPlan from '../../canvas/drawPlan.jsx'
import { PIXELS_PER_METRE } from '../../canvas/geometry.jsx'
import { floorPicture, topPicture } from '../../canvas/planPictures.jsx'
import previewRoom, { fromLibrary, sofa } from '../../data/previewRoom.jsx'
import { Pointer, SceneNote, ScenePanel } from './SceneParts.jsx'
import usePlay, { along, pointAt } from './usePlay.jsx'

const ROUND = 9 // seconds
const METRE = 0.096 // how much of the window's width a metre takes
const MIDDLE = { x: 1.39, y: 2.26 } // what is in the middle of the window, in metres on the plan

// The pointer's way over the plan, in metres. The library lies to the left of
// the room, so its first card has a place in metres too.
const CARD = [-2.72, 0.82]
const PATH = [
  [0, 0.6, 5.6],
  [1, ...CARD],
  [1.4, ...CARD],
  [2.4, 0.95, 1.95],
  [2.9, 1.15, 1.9],
  [3.9, 2, 0.46],
  [4.3, 2, 0.46],
  [5.3, 2.43, 0.46],
  [5.7, 2.43, 0.46],
  [6.6, 3.5, 3.1],
]
const PICKED = 1.2 // the seconds at which the sofa is picked up,
const DROPPED = 4 // is let go,
const HELD = [4.25, 5.4] // is moved along the wall,
const GONE = 8.6 // and is taken away for the next round
const EDGE = -0.6 // left of this the pointer is still over the library

// (a short name, so the plan's tag does not hide the sofa)
const carriedSofa = { ...sofa, name: 'Sofa' }
const shelf = [sofa, fromLibrary('cane-armchair', 0, 0), fromLibrary('floor-lamp', 0, 0)]

// what the note says, from which second on
const NOTES = [
  [0, null],
  [1.9, { text: 'Red: it would stand in the chair', red: true }],
  [3.4, null],
  [4.1, { text: 'The free space, measured as you move' }],
  [5.7, { text: 'It fits', done: true }],
  [GONE, null],
]
const noteAt = (second) => NOTES.findLastIndex(([from]) => second >= from)

// Keeps the plan on the canvas up to date. Returns show(second), which draws
// only when something has moved since the last picture.
const createPlan = (canvas) => {
  let drawn = ''
  let last = 0

  const show = (second) => {
    last = second
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width) return
    const [x, y] = along(PATH, second < DROPPED ? second : Math.min(second, HELD[1]))
    const carried = second >= PICKED && second < DROPPED && x > EDGE
    const stands = second >= DROPPED && second < GONE
    const now = [width, carried, stands, carried || stands ? x.toFixed(3) + y.toFixed(3) : ''].join()
    if (now === drawn) return
    drawn = now

    const sharp = Math.min(window.devicePixelRatio || 1, 2)
    if (canvas.width !== Math.round(width * sharp)) {
      canvas.width = Math.round(width * sharp)
      canvas.height = Math.round(height * sharp)
    }
    drawPlan(canvas.getContext('2d'), { width, height }, {
      ...previewRoom,
      furniture: stands ? [...previewRoom.furniture, { ...carriedSofa, x, y }] : previewRoom.furniture,
      ghostPiece: carried ? { ...carriedSofa, x, y } : null,
      selectedId: stands ? sofa.id : null,
      zoom: (width * METRE) / PIXELS_PER_METRE,
      center: MIDDLE,
      dpr: sharp,
      theme: 'dark',
      showNames: false,
      pictureOf: (piece) => topPicture(piece, again),
      floor: floorPicture(previewRoom, again),
    })
  }
  // a picture that arrives later is drawn as soon as it is there
  const again = () => {
    drawn = ''
    show(last)
  }

  new ResizeObserver(() => show(last)).observe(canvas)
  return show
}

const PlanScene = ({ clock }) => {
  const canvas = useRef(null)
  const plan = useRef(null)
  const pointer = useRef(null)
  const card = useRef(null) // the sofa's card in the library
  const [note, setNote] = useState(0)

  const frame = useCallback((second, still) => {
    const now = still ? GONE - 0.1 : second
    plan.current ??= createPlan(canvas.current)
    plan.current(now)
    setNote(noteAt(now))
    const [x, y] = along(PATH, now)
    // the plan's metres as parts of the window, which is 16 by 9
    const [left, top] = [0.5 + (x - MIDDLE.x) * METRE, 0.5 + ((y - MIDDLE.y) * METRE * 16) / 9]
    const dragged = now >= PICKED && now < DROPPED
    pointAt(pointer.current, left, top, {
      held: dragged || (now >= HELD[0] && now < HELD[1]),
      hidden: still || now < 0.15 || now > 6.5,
      carries: dragged && x <= EDGE,
    })
    card.current.dataset.picked = now >= 0.9 && now < DROPPED
  }, [])
  usePlay(clock, ROUND, frame)

  return (
    <>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      <ScenePanel title="Library" side="left">
        {shelf.map((item, i) => (
          <span key={item.id} ref={i === 0 ? card : undefined} className="scene-card">
            <img src={`/thumbnails/${item.id}.webp`} alt="" className="piece-photo" />
            {item.name}
          </span>
        ))}
      </ScenePanel>
      <SceneNote note={NOTES[note][1]} />
      <Pointer ref={pointer}>
        <img src={`/thumbnails/${sofa.id}.webp`} alt="" />
      </Pointer>
    </>
  )
}

export default PlanScene
