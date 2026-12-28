// The card in the middle of an empty plan. Instead of only saying "draw your
// room", it offers ready-made rooms: one click adds the walls of a
// rectangle or an L-shaped room, which can then be changed like any walls
// (drag the corners). Or the Wall tool, to draw from scratch. Or words: the
// planner then draws the room and furnishes it (ArrangePanel).

import Icon from '../Icon.jsx'
import useRoomStore from '../../store/useRoomStore.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import shapes from '../../data/roomShapes.jsx'
import ShapeOutline from '../ShapeOutline.jsx'

const choice =
  'group flex min-w-0 flex-1 flex-col items-center gap-2 rounded-xl border border-slate-700 bg-slate-950/40 px-3 py-4 text-sm max-sm:px-1 max-sm:text-xs transition duration-200 hover:-translate-y-0.5 hover:border-brand-500/60 hover:bg-brand-500/10 hover:shadow-lg'

const StartCard = () => {
  const addShape = useRoomStore((state) => state.addShape)
  const setTool = useEditorStore((state) => state.setTool)
  const requestFit = useEditorStore((state) => state.requestFit)
  const setArranging = useEditorStore((state) => state.setArranging)

  const addRoom = (corners) => {
    addShape(corners)
    requestFit()
  }

  return (
    // the empty space around the card lets the mouse through to the canvas
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
      <div className="start-card pointer-events-auto w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900/85 px-8 py-8 text-center max-sm:px-5 max-sm:py-6 shadow-2xl backdrop-blur">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-linear-to-br from-brand-200 to-brand-500 text-ink shadow-lg shadow-brand-500/30">
          <Icon name="compass" className="h-6 w-6" />
        </div>
        <h2 className="mt-5 text-2xl font-semibold text-slate-100">Start your room</h2>
        <p className="mt-2 text-sm text-slate-400">Pick a shape to begin, then drag its corners to fit your space.</p>

        <div className="mt-6 flex gap-3 max-sm:gap-2">
          {shapes.map((shape) => (
            <button key={shape.id} type="button" onClick={() => addRoom(shape.corners)} className={choice}>
              <span className="text-brand-400 transition-transform duration-300 group-hover:scale-110">
                <ShapeOutline corners={shape.corners} />
              </span>
              <span className="font-semibold text-slate-100">{shape.label}</span>
              <span className="text-xs text-slate-500">{shape.size}</span>
            </button>
          ))}
          <button type="button" onClick={() => setTool('wall')} className={choice}>
            <span className="grid h-10 w-10 place-items-center text-brand-400 transition-transform duration-300 group-hover:scale-110">
              <Icon name="pencil" className="h-7 w-7" />
            </span>
            <span className="font-semibold text-slate-100">Draw it</span>
            <span className="text-xs text-slate-500">
              Wall tool <kbd className="kbd">W</kbd>
            </span>
          </button>
        </div>

        <button type="button" onClick={() => setArranging(true)} className={choice + ' mt-3 w-full flex-row! gap-4! px-4! py-3! text-left'}>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-(image:--brass) text-ink">
            <Icon name="chat" className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-slate-100">Describe it</span>
            <span className="block text-xs text-slate-500">&ldquo;A 12 by 14 ft bedroom with a king bed and a desk&rdquo;</span>
          </span>
          <Icon name="arrow" className="h-4 w-4 shrink-0 text-brand-400 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  )
}

export default StartCard
