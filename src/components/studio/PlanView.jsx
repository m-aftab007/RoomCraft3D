// The floor plan of a design, as large as the space it gets. It is only to
// look at; drawing happens in the editor (PlanCanvas).
//
//   design      walls, openings, furniture and colours
//   names       false for a small picture: no names or lengths, less margin
//   selected    the id of the piece that is marked
//   clear       pixels at the top and bottom that something else covers;
//               the plan stays between them, its grid goes on behind

import { useEffect, useReducer, useRef, useState } from 'react'
import drawPlan from '../../canvas/drawPlan.jsx'
import { PIXELS_PER_METRE, getBounds } from '../../canvas/geometry.jsx'
import { floorPicture, topPicture } from '../../canvas/planPictures.jsx'
import { feet } from '../../lib/units.jsx'
import useThemeStore from '../../store/useThemeStore.jsx'

const PlanView = ({ design, names = true, selected = null, clear = [0, 0], className = '' }) => {
  const canvas = useRef(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  // draws the plan once more, when a picture of a piece has arrived
  const [arrived, repaint] = useReducer((times) => times + 1, 0)
  const theme = useThemeStore((state) => state.theme)
  const [above, below] = clear

  useEffect(() => {
    const element = canvas.current
    const observer = new ResizeObserver(() => setSize({ width: element.clientWidth, height: element.clientHeight }))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!size.width || !size.height) return
    const dpr = window.devicePixelRatio || 1
    canvas.current.width = size.width * dpr
    canvas.current.height = size.height * dpr
    const box = getBounds(design)
    // the lengths of the walls are written outside them
    const margin = names ? feet(2.2) : feet(0.6)
    const fit = Math.min(size.width / (box.maxX - box.minX + margin * 2), (size.height - above - below) / (box.maxY - box.minY + margin * 2))
    drawPlan(canvas.current.getContext('2d'), size, {
      ...design,
      zoom: fit / PIXELS_PER_METRE,
      center: { x: (box.minX + box.maxX) / 2, y: (box.minY + box.maxY) / 2 + (below - above) / 2 / fit },
      theme,
      selectedId: selected,
      showNames: names,
      showLengths: names,
      pictureOf: (piece) => topPicture(piece, repaint),
      floor: floorPicture(design, repaint),
    })
  }, [design, names, selected, above, below, size, theme, arrived])

  return <canvas ref={canvas} role="img" aria-label="Floor plan" className={'h-full w-full ' + className} />
}

export default PlanView
