// The large work area in the middle of the editor.
// It shows the 2D plan or the 3D scene, and on top of them:
//   2D  the help line, the start card of an empty plan, the scale bar and
//       the zoom buttons
//   3D  the help line, the camera switches and the colour panel
// plus the selection bar, the panel that changes a piece and the keyboard
// shortcuts panel in both.
//
// Behind both views is the soft backdrop .app-backdrop (index.css): the plan
// and the 3D view are see-through, so it shows around the room.

import { lazy, Suspense } from 'react'
import Icon from '../Icon.jsx'
import PlanCanvas from './PlanCanvas.jsx'
import SelectionBar from './SelectionBar.jsx'
import CameraToggle from './CameraToggle.jsx'
import ColorPanel from './ColorPanel.jsx'
import EditorHint from './EditorHint.jsx'
import StartCard from './StartCard.jsx'
import ZoomDock from './ZoomDock.jsx'
import ScaleBar from './ScaleBar.jsx'
import ShortcutsPanel from './ShortcutsPanel.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import useRoomStore from '../../store/useRoomStore.jsx'

// Three.js is a large library. lazy() keeps it out of the first download and
// only fetches it when the 3D view is opened for the first time.
const Scene3D = lazy(() => import('./Scene3D.jsx'))
const CustomisePanel = lazy(() => import('./CustomisePanel.jsx'))

// the card shown by the 3D view of an empty room
const Message = ({ icon, title, text }) => {
  return (
    // pointer-events-none lets the mouse go through the card to the canvas below
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
      <div className="max-w-md rounded-2xl border border-slate-700 bg-slate-900/80 px-10 py-8 text-center shadow-xl backdrop-blur">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-linear-to-br from-brand-200 to-brand-500 text-ink shadow-lg shadow-brand-500/30">
          <Icon name={icon} className="h-6 w-6" />
        </div>
        <h2 className="mt-5 text-2xl font-semibold text-slate-100">{title}</h2>
        <p className="mt-2 text-sm text-slate-400">{text}</p>
      </div>
    </div>
  )
}

const CanvasArea = () => {
  const view = useEditorStore((state) => state.view)
  const tool = useEditorStore((state) => state.tool)
  const cameraMode = useEditorStore((state) => state.cameraMode)
  const customising = useEditorStore((state) => state.customising)
  // the selector returns true or false, so this component only renders again
  // when the room goes from empty to not empty, not on every change
  const isEmpty = useRoomStore((state) => state.walls.length === 0 && state.furniture.length === 0)

  // a Suspense of its own: loading it must not blank the view behind it
  const customise = customising && (
    <Suspense fallback={null}>
      <CustomisePanel />
    </Suspense>
  )

  // relative, so the canvas and the overlays can be placed on top of each
  // other. min-w-0 lets the area shrink when the window gets narrow.
  const area = 'app-backdrop relative min-w-0 flex-1 overflow-hidden'

  if (view === '3d') {
    return (
      <main className={area}>
        {isEmpty ? (
          <Message
            icon="cube"
            title="Nothing to show in 3D yet"
            text="Switch to 2D View, draw some walls or add furniture, then come back."
          />
        ) : (
          // Suspense shows nothing for the moment Three.js is being downloaded
          <Suspense fallback={null}>
            <Scene3D />
            <EditorHint name={cameraMode} />
            <CameraToggle />
            <ColorPanel />
            {/* the same bar as in 2D, for a piece picked in 3D */}
            <SelectionBar />
            {customise}
          </Suspense>
        )}
        <ShortcutsPanel />
      </main>
    )
  }

  // the start card is only shown until a tool is picked, so it never covers the drawing
  const showStart = isEmpty && tool === 'select'

  return (
    <main className={area}>
      <PlanCanvas />

      {showStart ? <StartCard /> : <EditorHint name={tool} />}

      <ScaleBar />
      <ZoomDock />
      <SelectionBar />
      {customise}
      <ShortcutsPanel />
    </main>
  )
}

export default CanvasArea
