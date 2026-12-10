// From Uiverse.io by KlaujonRuamni - https://uiverse.io/KlaujonRuamni/evil-sheep-56
// MIT License, Copyright (c) KlaujonRuamni (Klaujon)
//
// A button of the 2D View / 3D View switch. The styles are in ViewButton.css.
//   on  true for the view that is showing

import './ViewButton.css'

const ViewButton = ({ on, onClick, children }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      // aria-pressed tells screen readers which view is switched on
      aria-pressed={on}
      className={'view-button' + (on ? ' view-button--on' : '')}
    >
      {children}
    </button>
  )
}

export default ViewButton
