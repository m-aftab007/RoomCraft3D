// The controls in the top corner of the 3D view: the Orbit / Walk switch,
// the button that shows or hides the wall measurements and the one that
// lowers the walls standing in front of the room.
// Like the 2D / 3D switch, they only write the choice to the editor store.
// The 3D scene reads it and changes the camera or the labels.

import Icon from '../Icon.jsx'
import Segmented from '../ui/Segmented.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'

const modes = [
  { id: 'orbit', label: 'Orbit', icon: 'rotate' },
  { id: 'walk', label: 'Walk', icon: 'walk' },
]

// a button that stays pressed until it is clicked again
const Toggle = ({ icon, title, on, onClick, children }) => (
  <button
    type="button"
    title={title}
    aria-pressed={on}
    onClick={onClick}
    className={
      'flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-semibold transition-colors ' +
      (on ? 'border-brand-500/50 bg-brand-500/15 text-brand-300' : 'border-slate-700 text-slate-400 hover:text-slate-100')
    }
  >
    <Icon name={icon} className="h-4 w-4" />
    <span className="hidden lg:inline">{children}</span>
  </button>
)

const CameraToggle = () => {
  const cameraMode = useEditorStore((state) => state.cameraMode)
  const setCameraMode = useEditorStore((state) => state.setCameraMode)
  const showMeasurements = useEditorStore((state) => state.showMeasurements)
  const toggleMeasurements = useEditorStore((state) => state.toggleMeasurements)
  const seeInside = useEditorStore((state) => state.seeInside)
  const toggleSeeInside = useEditorStore((state) => state.toggleSeeInside)

  return (
    // a frosted panel, so the controls read well over any room colour
    <div className="absolute top-3 right-3 flex h-12 items-center gap-1.5 rounded-2xl border border-slate-700 bg-slate-900/85 px-1 shadow-lg backdrop-blur">
      {/* both are about looking at the room from outside, so not in walk mode */}
      {cameraMode === 'orbit' && (
        <>
          <Toggle icon="eye" title="Lower the walls in front of the room" on={seeInside} onClick={toggleSeeInside}>
            See inside
          </Toggle>
          <Toggle icon="ruler" title="Show wall lengths" on={showMeasurements} onClick={toggleMeasurements}>
            Measurements
          </Toggle>
        </>
      )}

      <Segmented options={modes} value={cameraMode} onChange={setCameraMode} label="Camera" />
    </div>
  )
}

export default CameraToggle
