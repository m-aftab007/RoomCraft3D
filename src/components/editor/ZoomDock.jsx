// The zoom buttons, floating in the bottom right corner of the 2D plan so
// they are always in reach: zoom out, the zoom (click: back to 100%), zoom
// in, Fit, which zooms to show the whole room, and a switch for the names
// on the furniture.
// The zoom lives in the editor store, the status bar shows the same number.

import Icon from '../Icon.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'

const button =
  'grid h-8 min-w-8 place-items-center rounded-lg px-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100'

const ZoomDock = () => {
  const zoom = useEditorStore((state) => state.zoom)
  const pan = useEditorStore((state) => state.pan)
  const zoomIn = useEditorStore((state) => state.zoomIn)
  const zoomOut = useEditorStore((state) => state.zoomOut)
  const showArea = useEditorStore((state) => state.showArea)
  const requestFit = useEditorStore((state) => state.requestFit)
  const showNames = useEditorStore((state) => state.showNames)
  const toggleNames = useEditorStore((state) => state.toggleNames)
  const covered = useEditorStore((state) => state.covered) // by a panel at the right
  // on a phone a panel leaves room for one bar, and that is the one of the selection
  const giveWay = useEditorStore((state) => state.covered.bottom > 0 && state.selectedId !== null)

  if (giveWay) return null

  return (
    <div style={{ right: covered.right + 16 }} className="absolute bottom-4 flex items-center gap-0.5 rounded-xl border border-slate-700 bg-slate-900/90 p-1 shadow-lg backdrop-blur">
      <button type="button" title="Zoom out ( - )" aria-label="Zoom out" onClick={zoomOut} className={button}>
        <Icon name="minus" className="h-4 w-4" />
      </button>
      {/* fixed width, so the buttons stay put between 50% and 100% */}
      <button
        type="button"
        title="Back to 100%"
        onClick={() => showArea(1, pan)}
        className={button + ' w-14 text-xs font-semibold tabular-nums'}
      >
        {Math.round(zoom * 100)}%
      </button>
      <button type="button" title="Zoom in ( + )" aria-label="Zoom in" onClick={zoomIn} className={button}>
        <Icon name="plus" className="h-4 w-4" />
      </button>

      <span className="mx-1 h-5 w-px bg-slate-700" />
      <button
        type="button"
        title="Fit the whole room on screen ( F )"
        onClick={requestFit}
        className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
      >
        <Icon name="fit" className="h-4 w-4" />
        Fit
      </button>
      <button
        type="button"
        title="Show the names and sizes of the furniture"
        aria-pressed={showNames}
        onClick={toggleNames}
        className={
          'flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ' +
          (showNames ? 'bg-brand-500/15 text-brand-300' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100')
        }
      >
        <Icon name="tag" className="h-4 w-4" />
        Names
      </button>
    </div>
  )
}

export default ZoomDock
