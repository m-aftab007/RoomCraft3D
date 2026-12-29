// The line of help at the top of the work area, for the tool in use (or the
// 3D camera). Keys are shown as small key caps. It fades in again when the
// tool changes, and the x hides all hints for good (remembered for the next
// visit; the shortcuts panel can bring them back).

import Icon from '../Icon.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'

const Key = ({ children }) => <kbd className="kbd">{children}</kbd>

const hints = {
  select: (
    <>
      Click to select, drag to move. <Key>Del</Key> deletes, <Key>R</Key> rotates furniture.
    </>
  ),
  hand: <>Drag to move around the plan. The mouse wheel and the middle button work with every tool.</>,
  wall: (
    <>
      Click corner to corner, or drag. <Key>Esc</Key>, right-click or double-click to finish.
    </>
  ),
  door: <>Click on a wall to place a door. It opens to the side your mouse is on.</>,
  window: <>Click on a wall to place a window.</>,
  furniture: (
    <>
      Click on the plan to place the piece. <Key>Esc</Key> or right-click to stop.
    </>
  ),
  place: (
    <>
      Click in the room to place the piece. <Key>Esc</Key> or right-click to stop.
    </>
  ),
  orbit: <>Drag furniture in from the left. Click a piece or a door to select it, drag a piece to move it.</>,
  walk: (
    <>
      <Key>↑</Key> <Key>↓</Key> to walk, <Key>←</Key> <Key>→</Key> to turn, drag to look around. Click a door, or <Key>E</Key>, to
      open or close it.
    </>
  ),
}

const EditorHint = ({ name }) => {
  const hidden = useEditorStore((state) => state.hintsHidden)
  const setHintsHidden = useEditorStore((state) => state.setHintsHidden)
  const covered = useEditorStore((state) => state.covered) // by a panel at the right
  // on a phone a panel at the bottom leaves no room for it
  if (hidden || covered.bottom > 0) return null

  // in the middle over the plan. The 3D view has its camera buttons on the
  // right, so there the line goes to the left, and is left out on small screens
  const in3D = ['orbit', 'walk', 'place'].includes(name)
  const place = in3D ? 'left-3 hidden h-12 max-w-[calc(100%-34rem)] rounded-2xl xl:flex' : 'flex rounded-xl max-w-[calc(100%-2rem)] -translate-x-1/2'

  return (
    // keyed by the hint, so a new one fades in (editor-hint in index.css)
    <div
      key={name}
      style={in3D ? undefined : { left: `calc(50% - ${covered.right / 2}px)` }}
      className={
        'editor-hint absolute top-3 items-center gap-2 border border-slate-700 bg-slate-900/85 py-1.5 pr-1.5 pl-3.5 text-xs text-slate-400 shadow-lg backdrop-blur ' +
        place
      }
    >
      <span className="truncate">{hints[name]}</span>
      <button
        type="button"
        title="Hide hints (bring them back from the shortcuts panel)"
        aria-label="Hide hints"
        onClick={() => setHintsHidden(true)}
        className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-slate-500 transition-colors hover:bg-slate-800 hover:text-slate-200"
      >
        <Icon name="close" className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

export default EditorHint
