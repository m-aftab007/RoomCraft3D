// A small window of the editor, for the "Built for everyone" section
// (Audience.jsx): a title bar, the strip of tools, and the living room. Two
// scenes play in it, one after the other or whichever tab is open:
//   home     a sofa is dragged into the plan (PlanScene.jsx)
//   design   its fabric is changed in 3D, and the plan is shared
//            (FabricScene.jsx)
// `scene` picks which. onTime is told how far the scene is, from 0 to 1.
//
// The scenes are downloaded when the window comes near the screen, and play
// only while it is on it. The window leans a little towards the mouse, and a
// soft brass light breathes behind it. The styles are in EditorPreview.css.

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import tools from '../../data/tools.jsx'
import Icon3D from '../Icon3D.jsx'
import './EditorPreview.css'

const scenes = {
  home: lazy(() => import('./PlanScene.jsx')),
  design: lazy(() => import('./FabricScene.jsx')),
}

const TILT = 7 // degrees at the window's edge

const Scene = ({ name, shown, playing, onTime }) => {
  const Play = scenes[name]
  const state = !shown ? 'off' : playing ? 'plays' : 'waits'
  // the same object as long as nothing changes, or the scene would start over
  const clock = useMemo(() => ({ state, onTime }), [state, onTime])
  return (
    <div className="scene" data-on={shown}>
      <Play clock={clock} />
    </div>
  )
}

const EditorPreview = ({ scene, onTime }) => {
  const stageRef = useRef(null)
  const windowRef = useRef(null)
  const [near, setNear] = useState(false)
  const [onScreen, setOnScreen] = useState(false)

  useEffect(() => {
    const watch = (change, options) => {
      const observer = new IntersectionObserver((entries) => change(entries.at(-1).isIntersecting), options)
      observer.observe(stageRef.current)
      return observer
    }
    const observers = [
      watch((is) => is && setNear(true), { rootMargin: '100% 0px' }),
      watch(setOnScreen, { threshold: 0.3 }),
    ]
    return () => observers.forEach((observer) => observer.disconnect())
  }, [])

  // The lean is set straight on the element's style, so following the
  // mouse does not make React draw the scene again.
  const lean = (e) => {
    const box = stageRef.current.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width - 0.5 // -0.5 .. 0.5
    const y = (e.clientY - box.top) / box.height - 0.5
    windowRef.current.style.setProperty('--ry', `${x * TILT * 2}deg`)
    windowRef.current.style.setProperty('--rx', `${-y * TILT * 2}deg`)
  }
  const straighten = () => {
    windowRef.current.style.setProperty('--ry', '0deg')
    windowRef.current.style.setProperty('--rx', '0deg')
  }

  return (
    <div ref={stageRef} className="preview-stage" onMouseMove={lean} onMouseLeave={straighten} aria-hidden="true">
      <div className="preview-glow" />

      <div ref={windowRef} className="preview-window">
        {/* the title bar, with the switch between the plan and 3D */}
        <div className="flex items-center gap-1.5 border-b border-slate-700/80 px-3 py-2 text-xs">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
          <span className="flex-1 truncate px-2 font-medium text-slate-400">RoomCraft3D: Living room</span>
          <span className="preview-switch" data-second={scene === 'design'}>
            <span>2D</span>
            <span>3D</span>
          </span>
        </div>

        <div className="flex">
          {/* the strip of tools; on phones the room gets its place */}
          <div className="hidden flex-col items-center gap-0.5 border-r border-slate-700/80 px-1.5 py-2 sm:flex">
            {tools.map(({ id }, i) => (
              <span key={id} className={'rounded-lg p-1.5 ' + (i === 0 ? 'bg-brand-500/15 ring-1 ring-brand-500/40' : '')}>
                <Icon3D name={id} small on={i === 0} className="h-5 w-5" />
              </span>
            ))}
            <span className="my-1 h-px w-5 bg-slate-700" />
            <span className="p-1.5">
              <Icon3D name="furniture" small className="h-5 w-5" />
            </span>
          </div>

          <div className="preview-room">
            {near && (
              <Suspense fallback={null}>
                {Object.keys(scenes).map((name) => (
                  <Scene key={name} name={name} shown={name === scene} playing={onScreen} onTime={onTime} />
                ))}
              </Suspense>
            )}
          </div>
        </div>

        {/* the status bar */}
        <div className="flex justify-between border-t border-slate-700/80 px-3 py-1.5 text-[11px] text-slate-500 tabular-nums">
          <span>Living room, 17 × 14 ft</span>
          <span>Floor area 238 sq ft</span>
        </div>
      </div>
    </div>
  )
}

export default EditorPreview
