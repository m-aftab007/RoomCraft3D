// The thin strip of icons shown while the sidebar is collapsed.
//
// It is only a picture of what is inside the panel: as soon as the mouse
// reaches it, the full panel opens over it, so these icons are never clicked
// and are plain spans, not buttons. The current tool is highlighted, so the
// strip still tells the user which tool is active. The names are below them,
// so nobody has to guess what an icon means.

import Icon3D from '../Icon3D.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import useAuthStore from '../../store/useAuthStore.jsx'
import UserAvatar from '../UserAvatar.jsx'
import tools from '../../data/tools.jsx'

const Entry = ({ icon, label, on }) => (
  <span
    className={
      'flex w-14 flex-col items-center gap-0.5 rounded-lg py-1.5 text-[0.625rem] leading-3 font-medium ' +
      (on ? 'bg-brand-500/15 text-brand-300 ring-1 ring-brand-500/40' : 'text-slate-400')
    }
  >
    {/* small: the strip is narrow, so the fine lines are left out */}
    <Icon3D name={icon} small on={on} className="h-6 w-6" />
    {label}
  </span>
)

const SidebarRail = () => {
  const tool = useEditorStore((state) => state.tool)
  const email = useAuthStore((state) => state.user?.email)

  return (
    // h-full and mt-auto below push the avatar to the bottom of the strip
    <div className="flex h-full flex-col items-center gap-1 py-2.5">
      {tools.map((item) => (
        <Entry key={item.id} icon={item.id} label={item.label} on={tool === item.id} />
      ))}

      <span className="my-1.5 h-px w-8 bg-slate-700" />
      <Entry icon="furniture" label="Furniture" on={tool === 'furniture'} />

      {/* the user's avatar, where the panel shows it when it opens */}
      <span className="mt-auto">
        <UserAvatar email={email} />
      </span>
    </div>
  )
}

export default SidebarRail
