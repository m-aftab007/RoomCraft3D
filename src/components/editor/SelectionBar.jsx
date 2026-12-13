// Small bar at the bottom of the plan or the 3D view, shown while something is selected.
// It gives the selected item its actions as buttons, so deleting or rotating
// does not depend on knowing the keyboard shortcuts. It also shows the
// item's size, and doors and windows get - and + to make them narrower or wider.

import Icon from '../Icon.jsx'
import useRoomStore from '../../store/useRoomStore.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import { resizedOpening, wallLength } from '../../canvas/geometry.jsx'
import { formatLength, inches } from '../../lib/units.jsx'

const button = 'flex items-center gap-2 rounded px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-700'
const small = 'rounded p-1.5 text-slate-200 hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-transparent'
const label = 'px-2 text-sm text-slate-400'

const STEP = inches(3) // how much one click on - or + changes a door or window

const SelectionBar = () => {
  const selectedId = useEditorStore((state) => state.selectedId)
  const setSelectedId = useEditorStore((state) => state.setSelectedId)
  const remove = useRoomStore((state) => state.remove)
  const rotateFurniture = useRoomStore((state) => state.rotateFurniture)
  const resizeOpening = useRoomStore((state) => state.resizeOpening)
  const walls = useRoomStore((state) => state.walls)
  const openings = useRoomStore((state) => state.openings)
  const piece = useRoomStore((state) => state.furniture.find((p) => p.id === selectedId))

  if (!selectedId) return null

  const opening = openings.find((o) => o.id === selectedId)
  const wall = walls.find((w) => w.id === selectedId)

  // the opening's size after one step, or null when it would not fit
  const resized = (change) => opening && resizedOpening(opening, opening.width + change, walls, openings)
  const narrower = resized(-STEP)
  const wider = resized(STEP)
  const resize = (size) => resizeOpening(opening.id, size.offset, size.width)

  const handleDelete = () => {
    remove(selectedId)
    setSelectedId(null)
  }

  return (
    <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 p-1 shadow-xl">
      {piece && (
        <>
          <span className={label}>
            {piece.name} · {formatLength(piece.width)} × {formatLength(piece.depth)}
          </span>
          <button type="button" onClick={() => rotateFurniture(selectedId)} className={button}>
            <Icon name="rotate" className="h-4 w-4" />
            Rotate
          </button>
        </>
      )}
      {wall && <span className={label}>Wall · {formatLength(wallLength(wall))}</span>}
      {opening && (
        <>
          <span className={label}>{opening.type === 'door' ? 'Door' : 'Window'}</span>
          <button type="button" onClick={() => resize(narrower)} disabled={!narrower} className={small} title="Narrower">
            <Icon name="minus" className="h-4 w-4" />
          </button>
          <span className="w-14 text-center text-sm text-slate-200">{formatLength(opening.width)}</span>
          <button type="button" onClick={() => resize(wider)} disabled={!wider} className={small} title="Wider">
            <Icon name="plus" className="h-4 w-4" />
          </button>
        </>
      )}
      <button type="button" onClick={handleDelete} className={button}>
        <Icon name="trash" className="h-4 w-4" />
        Delete
      </button>
    </div>
  )
}

export default SelectionBar
