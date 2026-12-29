// The bar at the bottom of the editor.
//
//   left    the floor area of the closed rooms and how many walls and pieces
//           of furniture there are
//   middle  the helpers for the whole room: "Arrange", the AI assistant and
//           "Check layout". Each opens its panel at the right side. They stand
//           right below the 2D / 3D switch of the top bar.
//   right   the mouse position and the grid of the plan, whether everything is
//           saved, and a button for the keyboard shortcuts
//
// On a small screen the helpers are what is left, with the dot of the save
// state. (The zoom is shown by the zoom buttons, see ZoomDock.)
//
// Everything comes from the stores; this component only displays it.
// (Messages like "Link copied" are toasts, see lib/toast.)

import { useMemo } from 'react'
import Icon from '../Icon.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import useRoomStore, { hasUnsavedChanges } from '../../store/useRoomStore.jsx'
import { floorArea } from '../../canvas/roomStats.jsx'
import { formatArea, toFeet } from '../../lib/units.jsx'

const Divider = ({ className = '' }) => <span className={'h-3.5 w-px bg-slate-700 ' + className} />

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
    <span className="flex items-center gap-1.5" title={text}>
      <span className={'h-1.5 w-1.5 rounded-full max-sm:h-2 max-sm:w-2 ' + dot} />
      <span className="max-sm:sr-only">{text}</span>
    </span>
  )
}

// One of the helpers. It stays pressed while its panel is open.
const Helper = ({ icon, title, on, onClick, children }) => (
  <button
    type="button"
    title={title}
    aria-pressed={on}
    onClick={onClick}
    className="flex h-7 items-center gap-1.5 rounded-lg px-3 font-semibold text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100 aria-pressed:bg-brand-500 aria-pressed:text-ink max-sm:px-2"
  >
    <Icon name={icon} className="h-3.5 w-3.5 max-sm:hidden" />
    {children}
  </button>
)

const StatusBar = () => {
  const cursor = useEditorStore((state) => state.cursor)
  const in3D = useEditorStore((state) => state.view === '3d')
  const setShortcutsOpen = useEditorStore((state) => state.setShortcutsOpen)
  const arranging = useEditorStore((state) => state.arranging)
  const setArranging = useEditorStore((state) => state.setArranging)
  const assisting = useEditorStore((state) => state.assisting) // the open tab of the AI panel
  const setAssisting = useEditorStore((state) => state.setAssisting)
  const checking = assisting === 'Check layout'
  const walls = useRoomStore((state) => state.walls)
  const pieces = useRoomStore((state) => state.furniture.length)

  // only worked out again when the walls change, not on every mouse move
  const { area, rooms } = useMemo(() => floorArea(walls), [walls])

  return (
    // three parts, the outer ones equally wide, so the helpers are in the exact middle
    <footer className="grid h-11 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-4 border-t border-slate-700 bg-slate-900 px-4 text-xs whitespace-nowrap text-slate-400 tabular-nums max-lg:grid-cols-[1fr_auto] max-sm:gap-2 max-sm:px-3">
      <div className="flex min-w-0 items-center gap-3 overflow-hidden max-lg:hidden">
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

      <div role="group" aria-label="Helpers" className="flex w-fit items-center gap-0.5 rounded-xl border border-slate-700 bg-slate-950 p-0.5">
        {walls.length > 2 && (
          <Helper icon="wand" title="Find the best places for the furniture" on={arranging} onClick={() => setArranging(!arranging)}>
            Arrange
          </Helper>
        )}
        <Helper icon="chat" title="Ask about this room, make pictures or import a model" on={assisting !== null && !checking} onClick={() => setAssisting(assisting !== null && !checking ? null : 'Chat')}>
          AI assistant
        </Helper>
        <Helper icon="checkCircle" title="Check walkways, doors and distances" on={checking} onClick={() => setAssisting(checking ? null : 'Check layout')}>
          Check layout
        </Helper>
      </div>

      <div className="flex min-w-0 items-center justify-end gap-3">
        {/* these two belong to the plan. Always one decimal, so the text does
            not change width */}
        {!in3D && (
          <>
            <span className="hidden lg:inline">
              X {toFeet(cursor.x)} · Y {toFeet(cursor.y)} ft
            </span>
            <Divider className="max-xl:hidden" />
            <span className="hidden xl:inline">Grid 1 ft · snap 1 in</span>
            <Divider className="max-lg:hidden" />
          </>
        )}
        <SaveState />
        <button
          type="button"
          onClick={() => setShortcutsOpen(true)}
          title="Keyboard shortcuts ( ? )"
          className="-mr-1.5 flex items-center gap-1 rounded-md px-1.5 py-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 max-sm:hidden"
        >
          <Icon name="keyboard" className="h-4 w-4" />
          <kbd className="kbd">?</kbd>
        </button>
      </div>
    </footer>
  )
}

export default StatusBar
