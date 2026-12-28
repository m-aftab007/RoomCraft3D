// A box to type a length into, in feet and inches: 13' 2", 13 2, 158".
//
// It shows the length and, on Enter or when it is left, passes on what was
// typed. Something it cannot read puts the old length back. key makes React
// start a fresh box whenever the length changes from outside.

import { formatLength, parseLength } from '../../lib/units.jsx'

const LengthBox = ({ length, onChange, label, className = 'w-20' }) => {
  const apply = (input) => {
    // what is shown is rounded, so a box that was only visited is not read back
    if (input.value === formatLength(length)) return
    const value = parseLength(input.value)
    if (value !== null && Math.abs(value - length) > 1e-6) onChange(value)
    // also after a change that was not allowed in full: show the real length
    input.value = formatLength(length)
  }
  return (
    <input
      key={length}
      defaultValue={formatLength(length)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') apply(e.target)
        if (e.key === 'Escape') e.target.value = formatLength(length)
      }}
      onFocus={(e) => e.target.select()}
      onBlur={(e) => apply(e.target)}
      aria-label={`${label} in feet and inches`}
      title={`Type a length, like 13' 2" or 13 2`}
      className={
        'rounded border border-slate-600 bg-slate-900 px-2 py-1 text-center text-sm text-slate-100 tabular-nums outline-none focus:border-brand-400 ' +
        className
      }
    />
  )
}

export default LengthBox
