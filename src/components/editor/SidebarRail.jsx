// The thin strip of icons shown while the sidebar is collapsed.
//
// It is only a picture of what is inside the panel: as soon as the mouse
// reaches it, the full panel opens over it, so these icons are never clicked
// and are plain spans, not buttons. The current tool is highlighted, so the
// strip still tells the user which tool is active.

import Icon3D from '../Icon3D.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import useAuthStore from '../../store/useAuthStore.jsx'
import UserAvatar from '../UserAvatar.jsx'
import tools from '../../data/tools.jsx'

const SidebarRail = () => {
  const tool = useEditorStore((state) => state.tool)
  const email = useAuthStore((state) => state.user?.email)

  return (
    // h-full and mt-auto below push the avatar to the bottom of the strip
    <div className="flex h-full flex-col items-center gap-1 py-3">
      {tools.map((item) => (
        <span
          key={item.id}
          className={
            'rounded-lg p-1.5 ' +
            (tool === item.id ? 'bg-brand-500/15 ring-1 ring-brand-500/40' : '')
          }
        >
          {/* small: the strip is narrow, so the fine lines are left out */}
          <Icon3D name={item.id} small on={tool === item.id} className="h-6 w-6" />
        </span>
      ))}

      <span className="my-2 h-px w-6 bg-slate-700" />
      <span className="p-1.5">
        <Icon3D name="furniture" small className="h-6 w-6" />
      </span>

      {/* the user's avatar, where the panel shows it when it opens */}
      <span className="mt-auto">
        <UserAvatar email={email} />
      </span>
    </div>
  )
}

export default SidebarRail
