// Left side of the editor. It has two modes:
//
//   pinned    the full panel stays open beside the canvas, like before.
//   unpinned  only a thin strip of icons is shown. Moving the mouse onto it
//             slides the full panel out over the canvas, and it slides back
//             when the mouse leaves. (The idea comes from the Aceternity UI
//             sidebar by Manu Arora, on 21st.dev, which grows on hover.)
//
// The button in the panel header switches between the modes: a hide-sidebar
// icon that collapses the pinned panel, and a red pin that keeps the hovered
// panel open.
// Both values only matter to this component and have nothing to do with the
// room, so they are local state instead of living in a store.

import { useState } from 'react'
import SidebarPanel from './SidebarPanel.jsx'
import SidebarRail from './SidebarRail.jsx'

const Sidebar = () => {
  const [pinned, setPinned] = useState(false)
  // true while the mouse is over the unpinned sidebar
  const [hovered, setHovered] = useState(false)

  if (pinned) {
    return (
      <aside className="flex w-62 shrink-0 flex-col border-r border-slate-700 bg-slate-900">
        <SidebarPanel
          headerButton={{
            icon: 'hidePanel',
            title: 'Hide sidebar',
            // hovered is reset too, otherwise the panel would open again on the hover layout
            onClick: () => {
              setPinned(false)
              setHovered(false)
            },
          }}
        />
      </aside>
    )
  }

  return (
    // The aside itself only takes the strip's width (w-14) in the layout, so
    // the canvas does not change size on every hover. The panel inside is
    // absolutely positioned and grows over the canvas instead.
    //
    // onDragStart: dragging a piece of furniture out of the panel closes it,
    // so the whole plan is free to drop on. The panel stays mounted while
    // closed (it is only clipped), so the drag is not interrupted.
    <aside
      className="relative z-20 w-14 shrink-0"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onDragStart={() => setHovered(false)}
    >
      {/* overflow-hidden clips the panel while the width grows from w-14 to
          w-62, which gives the sliding-out effect */}
      <div
        className={
          'absolute inset-y-0 left-0 overflow-hidden border-r border-slate-700 bg-slate-900 transition-[width] duration-300 ease-out motion-reduce:transition-none ' +
          (hovered ? 'w-62 shadow-2xl shadow-black/40' : 'w-14')
        }
      >
        {/* the panel keeps its full width all the time, so its text never wraps while it slides */}
        <div
          className={
            'flex h-full w-62 flex-col transition-opacity duration-300 ' +
            (hovered ? 'opacity-100' : 'pointer-events-none opacity-0')
          }
        >
          <SidebarPanel headerButton={{ icon: 'pin', title: 'Keep sidebar open', onClick: () => setPinned(true) }} />
        </div>

        {/* the icon strip sits on top of the hidden panel and fades out when it opens */}
        <div
          className={
            'absolute inset-y-0 left-0 w-14 transition-opacity duration-200 ' +
            (hovered ? 'pointer-events-none opacity-0' : 'opacity-100')
          }
        >
          <SidebarRail />
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
