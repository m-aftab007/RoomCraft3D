// From Uiverse.io by Peary74 - https://uiverse.io/Peary74/kind-cougar-54
// MIT License, Copyright (c) Peary74 (Peary)
//
// The Save button of the editor's top bar. The styles are in SaveButton.css.
//   saving  true while a save is on its way: the button shows "Saving..."
//           and cannot be pressed again

import './SaveButton.css'

const SaveButton = ({ onClick, saving, title, className = '' }) => {
  return (
    <button type="button" title={title} onClick={onClick} disabled={saving} className={'save-button ' + className}>
      {/* two wrappers as in the original: the outer one is kept for its
          structure, the inner one grows on hover */}
      <div className="save-button__wrapper-1">
        <div className="save-button__wrapper">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="save-button__icon" aria-hidden="true">
            <path d="M22,15.04C22,17.23 20.24,19 18.07,19H5.93C3.76,19 2,17.23 2,15.04C2,13.07 3.43,11.44 5.31,11.14C5.28,11 5.27,10.86 5.27,10.71C5.27,9.33 6.38,8.2 7.76,8.2C8.37,8.2 8.94,8.43 9.37,8.8C10.14,7.05 11.13,5.44 13.91,5.44C17.28,5.44 18.87,8.06 18.87,10.83C18.87,10.94 18.87,11.06 18.86,11.17C20.65,11.54 22,13.13 22,15.04Z" />
          </svg>
        </div>
      </div>
      <span className="save-button__label">{saving ? 'Saving...' : 'Save'}</span>
    </button>
  )
}

export default SaveButton
