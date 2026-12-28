// The 2D View / 3D View switch in the middle of the top bar.
// It only writes the chosen view to the editor store. The canvas area reads
// the same value and decides what to show.

import Segmented from '../ui/Segmented.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'

// on a phone there is only room for "2D" and "3D"
const name = (dimensions) => (
  <span>
    {dimensions}
    <span className="max-sm:hidden"> View</span>
  </span>
)
const views = [
  { id: '2d', label: name('2D'), icon: 'grid' },
  { id: '3d', label: name('3D'), icon: 'cube' },
]

const ViewToggle = () => {
  const view = useEditorStore((state) => state.view)
  const setView = useEditorStore((state) => state.setView)

  return <Segmented options={views} value={view} onChange={setView} label="View" />
}

export default ViewToggle
