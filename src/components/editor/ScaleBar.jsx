// A small scale bar in the bottom left corner of the 2D plan, like on a
// map: a bar with its real length written next to it, so sizes on the plan
// are easy to judge at any zoom.
//
// The length is picked from a list of round numbers, the first one whose
// bar is at least 60 pixels long.

import { PIXELS_PER_METRE } from '../../canvas/geometry.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import { feet } from '../../lib/units.jsx'

const LENGTHS = [0.5, 1, 2, 5, 10, 20, 50, 100] // feet
const MIN_PIXELS = 60

const ScaleBar = () => {
  const zoom = useEditorStore((state) => state.zoom)
  const scale = PIXELS_PER_METRE * zoom
  const length = LENGTHS.find((ft) => feet(ft) * scale >= MIN_PIXELS) ?? LENGTHS.at(-1)
  const metres = feet(length)
  const label = length < 1 ? `${length * 12} in` : `${length} ft`

  return (
    <div className="pointer-events-none absolute bottom-5 left-5 hidden items-end sm:flex gap-2 text-xs font-semibold text-slate-400">
      {/* the bar: a line with a tick at each end */}
      <span
        className="h-2 border-x-2 border-b-2 border-slate-400 transition-[width] duration-300"
        style={{ width: metres * scale }}
      />
      <span className="leading-none">{label}</span>
    </div>
  )
}

export default ScaleBar
