// A small, live picture of the editor, for the "Built for everyone"
// section (Audience.jsx). It looks like the app's window: a title bar, the
// tool rail on the left, the 2D plan with a side panel, and a status bar.
// Inside it a short scene plays on a loop (previewScenes.jsx): one for
// homeowners, one for designers. `scene` picks which; a new scene starts
// from its beginning. Until `playing` is true the scene waits at its
// start, so it is not half over by the time the section is seen.
//
// The window leans a little towards the mouse while it is over it, and a
// soft blue glow breathes behind it. The styles are in EditorPreview.css.

import { useRef } from 'react'
import Icon from '../Icon.jsx'
import { HomeScene, DesignScene } from './previewScenes.jsx'
import './EditorPreview.css'

const TILT = 7 // degrees at the window's edge

// the tools down the left side, like the editor's rail
const TOOLS = ['select', 'wall', 'door', 'window', 'sofa']

const EditorPreview = ({ scene, playing = true }) => {
  const windowRef = useRef(null)

  // The lean is set straight on the element's style, so following the
  // mouse does not make React draw the scene again.
  const lean = (e) => {
    const box = windowRef.current.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width - 0.5 // -0.5 .. 0.5
    const y = (e.clientY - box.top) / box.height - 0.5
    windowRef.current.style.setProperty('--ry', `${x * TILT * 2}deg`)
    windowRef.current.style.setProperty('--rx', `${-y * TILT * 2}deg`)
  }
  const straighten = () => {
    windowRef.current.style.setProperty('--ry', '0deg')
    windowRef.current.style.setProperty('--rx', '0deg')
  }

  const Scene = scene === 'design' ? DesignScene : HomeScene

  return (
    <div className={'preview-stage' + (playing ? '' : ' preview-waiting')} onMouseMove={lean} onMouseLeave={straighten}>
      <div className="preview-glow" aria-hidden="true" />

      <div ref={windowRef} className="preview-window">
        {/* the title bar */}
        <div className="flex items-center border-b border-slate-700/80 px-3 py-2.5">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          </div>
          <span className="flex-1 text-center text-xs font-medium text-slate-400">RoomCraft3D — Living room</span>
          <span className="w-10" />
        </div>

        <div className="flex">
          {/* the tool rail; the first tool is the one in use */}
          <div className="flex flex-col gap-2 border-r border-slate-700/80 px-2 py-3">
            {TOOLS.map((tool, i) => (
              <span
                key={tool}
                className={
                  'flex h-7 w-7 items-center justify-center rounded-md ' +
                  (i === 0 ? 'bg-brand-500/20 text-brand-300' : 'text-slate-500')
                }
              >
                <Icon name={tool} className="h-4 w-4" />
              </span>
            ))}
          </div>

          {/* the plan; key restarts the scene when it changes */}
          <div className="blueprint-grid aspect-video flex-1">
            <Scene key={scene} />
          </div>
        </div>

        {/* the status bar */}
        <div className="flex justify-between border-t border-slate-700/80 px-3 py-1.5 text-[11px] tabular-nums text-slate-500">
          <span>Living room · 20 × 13 ft</span>
          <span>Area 260 sq ft · 100%</span>
        </div>
      </div>
    </div>
  )
}

export default EditorPreview
