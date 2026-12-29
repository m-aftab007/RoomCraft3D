// Small bar at the bottom of the plan or the 3D view, shown while something is selected.
// It gives the selected item its actions as buttons, so deleting or rotating
// does not depend on knowing the keyboard shortcuts. It also shows the
// item's size. Furniture can be opened in the panel that changes its look
// and size (CustomisePanel). Doors and windows get - and + to make them
// narrower or wider, a door can be opened and closed, and a wall gets a box to type its length into, with -
// and + for an inch.
// (A new length moves the next wall along, see setWallLength in the store.)

import Icon from '../Icon.jsx'
import LengthBox from '../ui/LengthBox.jsx'
import useRoomStore from '../../store/useRoomStore.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import { resizedOpening, wallLength } from '../../canvas/geometry.jsx'
import { formatLength, inches } from '../../lib/units.jsx'

const button = 'flex items-center gap-2 rounded px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-700'
const small = 'rounded p-1.5 text-slate-200 hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-transparent'
const label = 'px-2 text-sm text-slate-400'
const word = 'max-sm:sr-only' // on a phone the icons have to do

const STEP = inches(3) // how much one click on - or + changes a door or window
const WALL_STEP = inches(1) // and a wall

const SelectionBar = () => {
  const selectedId = useEditorStore((state) => state.selectedId)
  const setSelectedId = useEditorStore((state) => state.setSelectedId)
  const remove = useRoomStore((state) => state.remove)
  const rotateFurniture = useRoomStore((state) => state.rotateFurniture)
  const duplicateFurniture = useRoomStore((state) => state.duplicateFurniture)
  const customising = useEditorStore((state) => state.customising)
  const setCustomising = useEditorStore((state) => state.setCustomising)
  const covered = useEditorStore((state) => state.covered) // by a panel at the right
  const resizeOpening = useRoomStore((state) => state.resizeOpening)
  const setWallLength = useRoomStore((state) => state.setWallLength)
  const toggleDoor = useRoomStore((state) => state.toggleDoor)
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

  // where there is less room, beside a panel and on a phone, it stands above
  // the zoom buttons
  const place = covered.right > 0 ? 'bottom-17' : covered.bottom > 0 ? 'bottom-4' : 'bottom-4 max-sm:bottom-17'

  return (
    <div style={{ left: `calc(50% - ${covered.right / 2}px)` }} className={place + ' absolute flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-xl border border-slate-700 bg-slate-800 p-1 whitespace-nowrap shadow-xl'}>
      {piece && (
        <>
          <span className={label + ' max-sm:hidden'}>
            {piece.name} · {formatLength(piece.width)} × {formatLength(piece.depth)}
          </span>
          <button
            type="button"
            aria-pressed={customising}
            onClick={() => setCustomising(!customising)}
            className={customising ? button + ' bg-brand-500/15 text-brand-300' : button}
          >
            <Icon name="wand" className="h-4 w-4" />
            Customise
          </button>
          <button type="button" onClick={() => rotateFurniture(selectedId)} title="Rotate (R)" className={button}>
            <Icon name="rotate" className="h-4 w-4" />
            <span className={word}>Rotate</span>
          </button>
          <button type="button" onClick={() => setSelectedId(duplicateFurniture(selectedId))} title="Place another one like this" className={button}>
            <Icon name="copy" className="h-4 w-4" />
            <span className={word}>Copy</span>
          </button>
        </>
      )}
      {wall && (
        <>
          <span className={label}>Wall</span>
          <button type="button" onClick={() => setWallLength(wall.id, wallLength(wall) - WALL_STEP)} className={small} title="Shorter by an inch">
            <Icon name="minus" className="h-4 w-4" />
          </button>
          <LengthBox key={wall.id} label="Wall length" length={wallLength(wall)} onChange={(length) => setWallLength(wall.id, length)} />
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
          {opening.type === 'door' && (
            <button type="button" onClick={() => toggleDoor(opening.id)} className={button}>
              <Icon name="door" className="h-4 w-4" />
              {opening.closed ? 'Open' : 'Close'}
              <span className="sr-only">the door</span>
            </button>
          )}
        </>
      )}
      <button type="button" onClick={handleDelete} className={button}>
        <Icon name="trash" className="h-4 w-4" />
        <span className={word}>Delete</span>
      </button>
    </div>
  )
}

export default SelectionBar
