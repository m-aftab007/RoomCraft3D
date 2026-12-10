// From Uiverse.io by adamgiebl - https://uiverse.io/adamgiebl/silent-kangaroo-86
// MIT License, Copyright (c) adamgiebl (Adam Giebl)
//
// A button for the switches in the 3D view: Orbit / Walk and
// Measurements. The styles are in PressButton.css.
//   on  true for the chosen option: it stays pressed in

import './PressButton.css'

const PressButton = ({ on, onClick, title, children }) => {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      // aria-pressed tells screen readers the button is switched on
      aria-pressed={on}
      className={'press-button' + (on ? ' press-button--on' : '')}
    >
      {children}
    </button>
  )
}

export default PressButton
