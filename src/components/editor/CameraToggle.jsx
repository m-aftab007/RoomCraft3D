// The controls in the top corner of the 3D view: the Orbit / Walk switch
// and the button that shows or hides the wall measurements.
// Like the 2D / 3D switch, they only write the choice to the editor store.
// The 3D scene reads it and changes the camera or the labels.

import PressButton from '../ui/PressButton.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'

const modes = [
  { id: 'orbit', label: 'Orbit' },
  { id: 'walk', label: 'Walk' },
]

const CameraToggle = () => {
  const cameraMode = useEditorStore((state) => state.cameraMode)
  const setCameraMode = useEditorStore((state) => state.setCameraMode)
  const showMeasurements = useEditorStore((state) => state.showMeasurements)
  const toggleMeasurements = useEditorStore((state) => state.toggleMeasurements)

  return (
    <div className="absolute top-3 right-3 flex gap-4">
      {/* the labels float above the walls, so they are only offered in orbit view */}
      {cameraMode === 'orbit' && (
        <PressButton title="Show wall lengths" on={showMeasurements} onClick={toggleMeasurements}>
          Measurements
        </PressButton>
      )}

      <div className="flex gap-2">
        {modes.map((mode) => (
          <PressButton key={mode.id} on={mode.id === cameraMode} onClick={() => setCameraMode(mode.id)}>
            {mode.label}
          </PressButton>
        ))}
      </div>
    </div>
  )
}

export default CameraToggle
