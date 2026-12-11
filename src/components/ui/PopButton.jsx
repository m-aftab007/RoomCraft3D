// From Uiverse.io by augustin_4687 - https://uiverse.io/augustin_4687/modern-husky-6
// MIT License, Copyright (c) augustin_4687 (Augustin Hiebel)
//
// The yellow "New project" button on My Projects. The styles are in
// PopButton.css; the text (and an icon, if wanted) is passed as children.
// `small` makes a smaller copy with the same look, used for Import.

import './PopButton.css'

const PopButton = ({ onClick, title, small = false, children }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={small ? 'pop-button pop-button--small' : 'pop-button'}
    >
      <div className="pop-button__face">
        <span className="pop-button__label">{children}</span>
      </div>
    </button>
  )
}

export default PopButton
