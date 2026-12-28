// The controls in the top corner of the 3D view: the Orbit / Walk switch
// and the button that shows or hides the wall measurements.
// Like the 2D / 3D switch, they only write the choice to the editor store.
// The 3D scene reads it and changes the camera or the labels.

import Icon from '../Icon.jsx'
import Segmented from '../ui/Segmented.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'

const modes = [
  { id: 'orbit', label: 'Orbit', icon: 'rotate' },
  { id: 'walk', label: 'Walk', icon: 'walk' },
]

const CameraToggle = () => {
  const cameraMode = useEditorStore((state) => state.cameraMode)
  const setCameraMode = useEditorStore((state) => state.setCameraMode)
  const showMeasurements = useEditorStore((state) => state.showMeasurements)
  const toggleMeasurements = useEditorStore((state) => state.toggleMeasurements)

  return (
    // a frosted panel, so the controls read well over any room colour
    <div className="absolute top-3 right-3 flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/85 p-1.5 shadow-lg backdrop-blur">
      {/* the labels float above the walls, so they are only offered in orbit view */}
      {cameraMode === 'orbit' && (
        <button
          type="button"
          title="Show wall lengths"
          aria-pressed={showMeasurements}
          onClick={toggleMeasurements}
          className={
            'flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-semibold transition-colors ' +
            (showMeasurements
              ? 'border-brand-500/50 bg-brand-500/15 text-brand-300'
              : 'border-slate-700 text-slate-400 hover:text-slate-100')
          }
        >
          <Icon name="ruler" className="h-4 w-4" />
          Measurements
        </button>
      )}

      <Segmented options={modes} value={cameraMode} onChange={setCameraMode} label="Camera" />
    </div>
  )
}

export default CameraToggle
