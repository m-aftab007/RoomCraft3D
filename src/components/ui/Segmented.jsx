// A row of options with a brass pill that slides behind the chosen one, the
// same look as the Log in / Sign up tabs. Used for 2D View / 3D View in the
// top bar and for Orbit / Walk in the 3D view.
//
//   options   [{ id, label, icon }], icon is optional (an Icon name)
//   value     the id of the chosen option
//   onChange  called with the id of the option that was clicked
//   label     what the group is, for screen readers
// The looks are in Segmented.css.

import Icon from '../Icon.jsx'
import './Segmented.css'

const Segmented = ({ options, value, onChange, label }) => {
  const index = Math.max(
    options.findIndex((option) => option.id === value),
    0,
  )

  return (
    <div className="segmented" role="group" aria-label={label} style={{ '--count': options.length }}>
      <span className="segmented-pill" style={{ transform: `translateX(${index * 100}%)` }} aria-hidden="true" />
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={option.id === value}
          onClick={() => onChange(option.id)}
          className="segmented-option"
        >
          {option.icon && <Icon name={option.icon} className="h-4 w-4" />}
          {option.label}
        </button>
      ))}
    </div>
  )
}

export default Segmented
