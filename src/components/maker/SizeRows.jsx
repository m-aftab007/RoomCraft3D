// Width, depth and height of a piece: a slider for trying things out and a
// box for typing an exact size in feet and inches.
//
//   size     { width, depth, height } in metres
//   limits   [[smallest w, d, h], [largest w, d, h]]
//   onChange called with the side that changed: { width: 2.13 }

import LengthBox from '../ui/LengthBox.jsx'
import { INCH } from '../../lib/units.jsx'
import './maker.css'

const sides = [
  ['width', 'Width'],
  ['depth', 'Depth'],
  ['height', 'Height'],
]

const SizeRows = ({ size, limits, onChange }) => (
  <div className="space-y-2">
    {sides.map(([side, name], i) => {
      const [low, high] = [limits[0][i], limits[1][i]]
      const set = (value) => onChange({ [side]: Math.min(high, Math.max(low, value)) })
      return (
        <div key={side} className="grid grid-cols-[3.2rem_1fr_4.6rem] items-center gap-2.5 text-sm">
          <span className="text-slate-400">{name}</span>
          <input
            type="range"
            min={low}
            max={high}
            step={INCH / 2}
            value={size[side]}
            onChange={(e) => set(Number(e.target.value))}
            aria-label={name}
            className="maker-range"
            style={{ '--filled': `${((size[side] - low) / (high - low)) * 100}%` }}
          />
          <LengthBox length={size[side]} onChange={set} label={name} className="w-full" />
        </div>
      )
    })}
  </div>
)

export default SizeRows
