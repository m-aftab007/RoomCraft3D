// A delete button that only acts after it is held down, so a project is
// never deleted by one quick click. It reads "Delete"; on hover (or keyboard
// focus) it says "Hold to delete". While pressed, solid red fills it from
// left to right and the text turns white where the red has reached. Letting
// go early drains the fill and nothing happens. When the fill is full,
// onDone runs at once: there is no extra waiting step after it.
// The styles are in HoldButton.css.
//
//   label      the normal text, e.g. "Delete"
//   holdLabel  the text on hover, e.g. "Hold to delete"
//   onDone     called once the button has been held long enough
//
// Space and Enter work too: holding the key down fills the button the same way.

import { useEffect, useRef, useState } from 'react'
import './HoldButton.css'

const HOLD_MS = 1200 // keep in step with --hold-time in HoldButton.css

// The two texts, drawn twice: once in red on the pale button and once in
// white on the red fill, which is clipped to how far it has grown. Both
// copies sit in exactly the same spot, so the text seems to change colour
// as the fill passes over it.
const Labels = ({ label, holdLabel }) => (
  <span className="hold-button__labels" aria-hidden="true">
    <span className="hold-button__label">{label}</span>
    <span className="hold-button__label hold-button__label--hold">{holdLabel}</span>
  </span>
)

const HoldButton = ({ label, holdLabel, onDone }) => {
  const [holding, setHolding] = useState(false)
  const timer = useRef(null)

  const start = () => {
    if (timer.current) return
    setHolding(true)
    timer.current = setTimeout(() => {
      timer.current = null
      setHolding(false)
      onDone()
    }, HOLD_MS)
  }

  const stop = () => {
    clearTimeout(timer.current)
    timer.current = null
    setHolding(false)
  }

  // a timer left running when the popup closes must not delete anything
  useEffect(() => () => clearTimeout(timer.current), [])

  // e.repeat is true for the repeats a held key sends; only the first starts
  const onKeyDown = (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault()
      start()
    }
  }
  const onKeyUp = (e) => {
    if (e.key === ' ' || e.key === 'Enter') stop()
  }

  return (
    <button
      type="button"
      aria-label={holdLabel}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      className={'modal-button hold-button' + (holding ? ' hold-button--holding' : '')}
    >
      <Labels label={label} holdLabel={holdLabel} />
      <span className="hold-button__fill" aria-hidden="true">
        <Labels label={label} holdLabel={holdLabel} />
      </span>
    </button>
  )
}

export default HoldButton
