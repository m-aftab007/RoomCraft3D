// The bar at the bottom of the editor.
//
//   left   the floor area of the closed rooms and how many walls and pieces
//          of furniture there are
//   right  whether everything is saved, the grid size, the mouse position,
//          the zoom, and a button for the keyboard shortcuts
//
// Everything comes from the stores; this component only displays it.
// (Messages like "Link copied" are toasts, see lib/toast.)

import { useMemo } from 'react'
import LayoutReview from './LayoutReview.jsx'
import Icon from '../Icon.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import useRoomStore, { hasUnsavedChanges } from '../../store/useRoomStore.jsx'
import { floorArea } from '../../canvas/roomStats.jsx'
import { formatArea, toFeet } from '../../lib/units.jsx'

const Divider = () => <span className="h-3.5 w-px bg-slate-700" />

// "1 wall", "4 walls"
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

// the save state as a coloured dot and a few words
const SaveState = () => {
  const inCloud = useRoomStore((state) => state.projectId !== null)
  const unsaved = useRoomStore(hasUnsavedChanges)

  const [dot, text] = !inCloud
    ? ['bg-amber-500', 'Not in your projects yet']
    : unsaved
      ? ['bg-amber-500', 'Unsaved changes']
      : ['bg-emerald-500', 'All changes saved']

  return (
    <span className="flex items-center gap-1.5">
      <span className={'h-1.5 w-1.5 rounded-full ' + dot} />
      {text}
    </span>
  )
}

const StatusBar = () => {
  const cursor = useEditorStore((state) => state.cursor)
  const zoom = useEditorStore((state) => state.zoom)
  const setShortcutsOpen = useEditorStore((state) => state.setShortcutsOpen)
  const walls = useRoomStore((state) => state.walls)
  const pieces = useRoomStore((state) => state.furniture.length)

  // only worked out again when the walls change, not on every mouse move
  const { area, rooms } = useMemo(() => floorArea(walls), [walls])

  return (
    <footer className="flex h-8 shrink-0 items-center justify-between gap-4 border-t border-slate-700 bg-slate-900 px-4 text-xs whitespace-nowrap text-slate-400 tabular-nums">
      <div className="flex min-w-0 items-center gap-3">
        {rooms > 0 ? (
          <span>
            Floor area <strong className="font-semibold text-slate-200">{formatArea(area)}</strong>
          </span>
        ) : (
          // walls drawn, but they do not close a room yet
          walls.length > 0 && <span>Close the walls to see the floor area</span>
        )}
        {walls.length > 0 && <Divider />}
        <span>
          {count(walls.length, 'wall')} · {count(pieces, 'item')}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <LayoutReview />
        <SaveState />
        <Divider />
        <span className="hidden md:inline">Grid 1 ft · snap 1 in</span>
        <Divider />
        {/* always one decimal, so the text does not change width */}
        <span className="hidden sm:inline">
          X {toFeet(cursor.x)} · Y {toFeet(cursor.y)} ft
        </span>
        <Divider />
        <span>{Math.round(zoom * 100)}%</span>
        <button
          type="button"
          onClick={() => setShortcutsOpen(true)}
          title="Keyboard shortcuts ( ? )"
          className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
        >
          <Icon name="keyboard" className="h-4 w-4" />
          <kbd className="kbd">?</kbd>
        </button>
      </div>
    </footer>
  )
}

export default StatusBar
