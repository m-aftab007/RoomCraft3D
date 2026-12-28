// The keyboard shortcuts of the editor, in a small panel over the work
// area. It opens with the ? key or the keyboard button in the status bar,
// and closes with Esc (useEditorKeys), the x or a click outside it.
// It is also where hidden hints can be switched back on.

import Icon from '../Icon.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import tools from '../../data/tools.jsx'

const groups = [
  {
    title: 'Tools',
    rows: tools.map((tool) => [tool.label, [tool.key]]),
  },
  {
    title: 'Edit',
    rows: [
      ['Delete the selected item', ['Del']],
      ['Rotate the selected furniture', ['R']],
      ['Undo', ['Ctrl', 'Z']],
      ['Redo', ['Ctrl', 'Y']],
      ['Stop drawing / put the tool down', ['Esc']],
    ],
  },
  {
    title: 'View',
    rows: [
      ['Fit the room on screen', ['F']],
      ['Zoom in / out', ['+', '−']],
      ['Zoom at the mouse', ['Ctrl', 'Scroll']],
      ['Move around the plan', ['Scroll']],
      ['This panel', ['?']],
    ],
  },
]

const ShortcutsPanel = () => {
  const open = useEditorStore((state) => state.shortcutsOpen)
  const setOpen = useEditorStore((state) => state.setShortcutsOpen)
  const hintsHidden = useEditorStore((state) => state.hintsHidden)
  const setHintsHidden = useEditorStore((state) => state.setHintsHidden)
  if (!open) return null

  return (
    <div
      className="shortcuts-backdrop absolute inset-0 z-30 grid place-items-center bg-slate-950/50 p-6 backdrop-blur-[2px]"
      onMouseDown={(event) => event.target === event.currentTarget && setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        className="shortcuts-card relative w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 id="shortcuts-title" className="flex items-center gap-2 text-lg font-semibold text-slate-100">
            <Icon name="keyboard" className="h-5 w-5 text-brand-400" />
            Keyboard shortcuts
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setOpen(false)}
            className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid gap-6 sm:grid-cols-3">
          {groups.map((group) => (
            <div key={group.title}>
              <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">{group.title}</p>
              <ul className="mt-2 space-y-2 text-sm">
                {group.rows.map(([label, keys]) => (
                  <li key={label} className="flex items-center justify-between gap-3 text-slate-300">
                    <span>{label}</span>
                    <span className="flex shrink-0 gap-1">
                      {keys.map((key) => (
                        <kbd key={key} className="kbd">
                          {key}
                        </kbd>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <label className="mt-6 flex items-center gap-2 border-t border-slate-800 pt-4 text-sm text-slate-400">
          <input
            type="checkbox"
            checked={!hintsHidden}
            onChange={(event) => setHintsHidden(!event.target.checked)}
            className="h-4 w-4 accent-brand-500"
          />
          Show the help line at the top of the work area
        </label>
      </div>
    </div>
  )
}

export default ShortcutsPanel
