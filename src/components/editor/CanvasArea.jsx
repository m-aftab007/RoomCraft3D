// The large work area in the middle of the editor.
// It shows the 2D plan or the 3D scene, and on top of them:
//   2D  the help line, the start card of an empty plan, the scale bar and
//       the zoom buttons
//   3D  the help line, the camera switches and the colour panel
// plus the selection bar, the panels that change a piece and arrange the
// room, and the keyboard shortcuts panel in both.
//
// Behind both views is the soft backdrop .app-backdrop (index.css): the plan
// and the 3D view are see-through, so it shows around the room.

import { lazy, Suspense, useEffect, useState } from 'react'
import Icon from '../Icon.jsx'
import PlanCanvas from './PlanCanvas.jsx'
import SelectionBar from './SelectionBar.jsx'
import CameraToggle from './CameraToggle.jsx'
import ColorPanel from './ColorPanel.jsx'
import EditorHint from './EditorHint.jsx'
import Assistant from './Assistant.jsx'
import StartCard from './StartCard.jsx'
import ZoomDock from './ZoomDock.jsx'
import ScaleBar from './ScaleBar.jsx'
import ShortcutsPanel from './ShortcutsPanel.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import useRoomStore from '../../store/useRoomStore.jsx'

// Three.js is a large library, so it is kept out of the first download. The
// patterns of wood, cloth and floor are painted along with it, in the
// background (three/paintRoom.jsx), so the room can be built in one go.
const get3DReady = async () => {
  const [scene, { paintHouse }] = await Promise.all([import('./Scene3D.jsx'), import('../../three/paintRoom.jsx')])
  await paintHouse(useRoomStore.getState())
  return scene
}
const Scene3D = lazy(get3DReady)
const CustomisePanel = lazy(() => import('./CustomisePanel.jsx'))
const ArrangePanel = lazy(() => import('./ArrangePanel.jsx'))

const REST = 1500 // ms without a change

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
  const arranging = useEditorStore((state) => state.arranging)
  const assisting = useEditorStore((state) => state.assisting !== null)
  const placing = useEditorStore((state) => state.placingItem !== null)
  // the selector returns true or false, so this component only renders again
  // when the room goes from empty to not empty, not on every change
  const isEmpty = useRoomStore((state) => state.walls.length === 0 && state.furniture.length === 0)
  // true while the 3D view covers the plan. The plan stays until then, so
  // there is no empty moment while Three.js is being downloaded.
  const [drawn, setDrawn] = useState(false)

  const in3D = view === '3d'

  // Sooner or later everybody looks at the plan in 3D. When the hand rests
  // for a moment, that is prepared, so the switch does not have to wait.
  const furniture = useRoomStore((state) => state.furniture)
  const floorStyle = useRoomStore((state) => state.floorStyle)
  useEffect(() => {
    if (in3D || isEmpty || navigator.connection?.saveData) return
    const rest = setTimeout(() => get3DReady().catch(() => {}), REST)
    return () => clearTimeout(rest)
  }, [in3D, isEmpty, furniture, floorStyle])

  // the start card is only shown until a tool is picked, so it never covers the drawing
  const showStart = isEmpty && tool === 'select' && !arranging && !assisting

  return (
    // relative, so the canvas and the overlays can be placed on top of each
    // other. min-w-0 lets the area shrink when the window gets narrow.
    <main data-view={view} className="app-backdrop relative min-w-0 flex-1 overflow-hidden">
      {(!in3D || (!isEmpty && !drawn)) && <PlanCanvas />}

      {!in3D && (
        <>
          {showStart && <StartCard />}
          {!(isEmpty && tool === 'select') && <EditorHint name={tool} />}
          <ScaleBar />
          <ZoomDock />
        </>
      )}

      {in3D && isEmpty && (
        <Message
          icon="cube"
          title="Nothing to show in 3D yet"
          text="Switch to 2D View, draw some walls or add furniture, then come back."
        />
      )}
      {in3D && !isEmpty && (
        <Suspense fallback={null}>
          <Scene3D onDrawn={setDrawn} />
          <EditorHint name={placing ? 'place' : cameraMode} />
          <CameraToggle />
          <ColorPanel />
        </Suspense>
      )}

      {/* the same in both views, for a piece picked in either */}
      <SelectionBar />
      {(customising || arranging) && (
        // a Suspense of its own: loading it must not blank the view behind it
        <Suspense fallback={null}>{arranging ? <ArrangePanel /> : <CustomisePanel />}</Suspense>
      )}
      <Assistant />
      <ShortcutsPanel />
    </main>
  )
}

export default CanvasArea
