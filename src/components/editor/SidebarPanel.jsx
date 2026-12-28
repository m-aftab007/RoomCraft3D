// The full "Project Explorer" panel: a header, the two groups (The Structure
// with the drawing tools, The Furniture with the catalogue, see
// FurnitureList) and the user's avatar at the bottom. (The zoom buttons
// float over the plan, see ZoomDock.)
//
// The same panel is used in both sidebar modes, so the button in the header
// is passed in by Sidebar.jsx: it collapses a pinned panel, or pins one that
// is only open because the mouse is over it.

import Icon3D from '../Icon3D.jsx'
import SidebarGroup from './SidebarGroup.jsx'
import FurnitureList from './FurnitureList.jsx'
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
        <span className="text-xs font-semibold tracking-[0.12em] whitespace-nowrap text-slate-300 uppercase">
          Project Explorer
        </span>
        {/* The pin (keep the sidebar open) or the hide button, as a 3D icon.
            "group" lets the icon move on hover (Icon3D.css) and shows the
            label under the button straight away, without the delay of the
            browser's own tooltip. */}
        <button
          type="button"
          aria-label={headerButton.title}
          onClick={headerButton.onClick}
          className={
            'group relative rounded-md p-0.5 transition-colors ' +
            (headerButton.icon === 'pin' ? 'hover:bg-red-500/15' : 'hover:bg-brand-500/15')
          }
        >
          <Icon3D name={headerButton.icon} className="h-6 w-6" />
          <span className="pointer-events-none absolute top-full right-0 z-30 mt-1.5 rounded-md bg-slate-950 px-2 py-1 text-xs whitespace-nowrap text-slate-200 opacity-0 shadow-lg ring-1 ring-slate-700 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
            {headerButton.title}
          </span>
        </button>
      </div>

      {/* flex-1 fills the space above the user card, and scrolls if the lists get long */}
      <div className="thin-scroll flex-1 overflow-y-auto p-2">
        <SidebarGroup icon="structure" title="The Structure">
          {tools.map((item) => (
            <button
              key={item.id}
              type="button"
              title={`${item.label} (${item.key})`}
              onClick={() => setTool(item.id)}
              className={
                // "group" lets the icon lift when the row is hovered; the
                // chosen tool gets a thin ring and a soft brass glow
                'group flex w-full items-center gap-3 rounded-lg px-3 py-1.5 text-sm transition-colors ' +
                (tool === item.id
                  ? 'bg-brand-500/15 text-brand-300 shadow-[0_0_18px_rgba(224,156,51,0.22)] ring-1 ring-brand-500/40'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-white')
              }
            >
              <Icon3D name={item.id} on={tool === item.id} />
              {item.label}
              {/* its keyboard shortcut */}
              <kbd className="kbd ml-auto">{item.key}</kbd>
            </button>
          ))}
        </SidebarGroup>

        <SidebarGroup icon="furniture" title="The Furniture">
          <FurnitureList />
        </SidebarGroup>
      </div>

      {/* the logged-in user at the very bottom; its card opens to the right, over the canvas */}
      <div className="border-t border-slate-800 px-2.5 py-3">
        <UserCard user={user} side="right" align="end" showName />
      </div>
    </>
  )
}

export default SidebarPanel
