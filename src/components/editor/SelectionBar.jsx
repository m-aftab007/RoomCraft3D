// Small bar at the bottom of the plan or the 3D view, shown while something is selected.
// It gives the selected item its actions as buttons, so deleting or rotating
// does not depend on knowing the keyboard shortcuts. It also shows the
// item's size. Doors and windows get - and + to make them narrower or wider,
// and a wall gets a box to type its length into, with - and + for an inch.
// (A new length moves the next wall along, see setWallLength in the store.)

import Icon from '../Icon.jsx'
import useRoomStore from '../../store/useRoomStore.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import { resizedOpening, wallLength } from '../../canvas/geometry.jsx'
import { formatLength, inches, parseLength } from '../../lib/units.jsx'

const button = 'flex items-center gap-2 rounded px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-700'
const small = 'rounded p-1.5 text-slate-200 hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-transparent'
const label = 'px-2 text-sm text-slate-400'

const STEP = inches(3) // how much one click on - or + changes a door or window
const WALL_STEP = inches(1) // and a wall

// The length box: shows the wall's length, and on Enter (or leaving the box)
// gives the wall what was typed. Something it cannot read puts the old
// length back. key makes React start a fresh box whenever the length changes.
const LengthBox = ({ length, onChange }) => {
  const apply = (input) => {
    const value = parseLength(input.value)
    if (value !== null && Math.abs(value - length) > 1e-6) onChange(value)
    else input.value = formatLength(length)
  }
  return (
    <input
      key={length}
      defaultValue={formatLength(length)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') apply(e.target)
        if (e.key === 'Escape') e.target.value = formatLength(length)
      }}
      onBlur={(e) => apply(e.target)}
      aria-label="Wall length in feet and inches"
      title={`Type a length, like 13' 2" or 13 2`}
      className="w-20 rounded border border-slate-600 bg-slate-900 px-2 py-1 text-center text-sm text-slate-100 outline-none focus:border-brand-400"
    />
  )
}

const SelectionBar = () => {
  const selectedId = useEditorStore((state) => state.selectedId)
  const setSelectedId = useEditorStore((state) => state.setSelectedId)
  const remove = useRoomStore((state) => state.remove)
  const rotateFurniture = useRoomStore((state) => state.rotateFurniture)
  const resizeOpening = useRoomStore((state) => state.resizeOpening)
  const setWallLength = useRoomStore((state) => state.setWallLength)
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
      {wall && (
        <>
          <span className={label}>Wall</span>
          <button type="button" onClick={() => setWallLength(wall.id, wallLength(wall) - WALL_STEP)} className={small} title="Shorter by an inch">
            <Icon name="minus" className="h-4 w-4" />
          </button>
          <LengthBox key={wall.id} length={wallLength(wall)} onChange={(length) => setWallLength(wall.id, length)} />
          <button type="button" onClick={() => setWallLength(wall.id, wallLength(wall) + WALL_STEP)} className={small} title="Longer by an inch">
            <Icon name="plus" className="h-4 w-4" />
          </button>
        </>
      )}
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
