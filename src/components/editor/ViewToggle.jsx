// The 2D View / 3D View switch in the middle of the top bar.
// It only writes the chosen view to the editor store. The canvas area reads
// the same value and decides what to show.

import ViewButton from '../ui/ViewButton.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'

const views = [
  { id: '2d', label: '2D View' },
  { id: '3d', label: '3D View' },
]

const ViewToggle = () => {
  const view = useEditorStore((state) => state.view)
  const setView = useEditorStore((state) => state.setView)

  return (
    <div className="flex gap-3">
      {views.map((item) => (
        <ViewButton key={item.id} on={item.id === view} onClick={() => setView(item.id)}>
          {item.label}
        </ViewButton>
      ))}
    </div>
  )
}

export default ViewToggle
