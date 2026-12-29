// A panel at the side of the work area lies over a part of the room. This
// tells the plan and the 3D view how much is covered, and they show the room
// in the middle of what is left. On a phone the panel is at the bottom.
//
//   const panel = usePanelSpace()       <aside ref={panel} ...>
//   usePanelSpace({ fit: true })        also shows the whole room on the plan

import { useEffect, useRef } from 'react'
import useEditorStore from '../store/useEditorStore.jsx'

const GLIDE = 280 // ms the room takes to move over
let frame = 0

const glideTo = (goal, fit) => {
  cancelAnimationFrame(frame)
  const from = useEditorStore.getState().covered
  const start = performance.now()
  const length = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : GLIDE
  const step = () => {
    const t = Math.min(1, (performance.now() - start) / length || 0)
    const part = length ? 1 - (1 - t) ** 3 : 1
    const between = (side) => from[side] + (goal[side] - from[side]) * part
    // a fit at every step makes the plan grow or shrink smoothly
    useEditorStore.setState({ covered: { right: between('right'), bottom: between('bottom') }, ...(fit && { fitPending: true }) })
    if (part < 1) frame = requestAnimationFrame(step)
  }
  step()
}

const usePanelSpace = ({ fit = false } = {}) => {
  const ref = useRef(null)

  useEffect(() => {
    const panel = ref.current
    let last = panel.offsetWidth ? '' : JSON.stringify({ right: 0, bottom: 0 })
    // (offsetLeft is where the panel belongs, also while it still slides in)
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = panel.parentElement
      const beside = panel.offsetWidth < width / 2
      const hidden = panel.offsetWidth === 0 // (the AI panel stays on the page while it is closed)
      const goal = hidden ? { right: 0, bottom: 0 } : beside ? { right: width - panel.offsetLeft, bottom: 0 } : { right: 0, bottom: height - panel.offsetTop }
      if (last === JSON.stringify(goal)) return
      last = JSON.stringify(goal)
      glideTo(goal, fit)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(panel)
    observer.observe(panel.parentElement)
    return () => {
      observer.disconnect()
      glideTo({ right: 0, bottom: 0 }, false)
    }
  }, [fit])

  return ref
}

export default usePanelSpace
