// The full "Project Explorer" panel: a header, the two groups (The Structure
// with the drawing tools, The Furniture with the catalogue, see
// FurnitureList), the zoom buttons and the user's avatar at the bottom.
//
// The same panel is used in both sidebar modes, so the button in the header
// is passed in by Sidebar.jsx: it collapses a pinned panel, or pins one that
// is only open because the mouse is over it.

import Icon from '../Icon.jsx'
import SidebarGroup from './SidebarGroup.jsx'
import FurnitureList from './FurnitureList.jsx'
import ZoomControl from './ZoomControl.jsx'
import UserCard from '../projects/UserCard.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import useAuthStore from '../../store/useAuthStore.jsx'
import tools from '../../data/tools.jsx'

const SidebarPanel = ({ headerButton }) => {
  const tool = useEditorStore((state) => state.tool)
  const setTool = useEditorStore((state) => state.setTool)
  const user = useAuthStore((state) => state.user)

  return (
    <>
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <span className="font-mono text-xs tracking-wider whitespace-nowrap text-slate-300 uppercase">
          Project Explorer
        </span>
        <button
          type="button"
          title={headerButton.title}
          onClick={headerButton.onClick}
          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <Icon name={headerButton.icon} className="h-4 w-4" />
        </button>
      </div>

      {/* flex-1 fills the space above the zoom buttons, and scrolls if the lists get long */}
      <div className="flex-1 overflow-y-auto p-2">
        <SidebarGroup icon="home" title="The Structure">
          {tools.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTool(item.id)}
              className={
                'flex w-full items-center gap-3 rounded px-3 py-2 text-sm ' +
                (tool === item.id
                  ? 'bg-blue-500/15 text-blue-300'
                  : 'text-slate-400 hover:text-white')
              }
            >
              <Icon name={item.id} className="h-4 w-4" />
              {item.label}
            </button>
          ))}
        </SidebarGroup>

        <SidebarGroup icon="sofa" title="The Furniture">
          <FurnitureList />
        </SidebarGroup>
      </div>

      <ZoomControl />

      {/* the logged-in user at the very bottom; its card opens to the right, over the canvas */}
      <div className="border-t border-slate-800 px-2.5 py-3">
        <UserCard user={user} side="right" align="end" showName />
      </div>
    </>
  )
}

export default SidebarPanel
