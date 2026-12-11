// From Uiverse.io by augustin_4687 - https://uiverse.io/augustin_4687/modern-husky-6
// MIT License, Copyright (c) augustin_4687 (Augustin Hiebel)
//
// The "New project" button on My Projects. The styles are in
// PopButton.css; the text (and an icon, if wanted) is passed as children.
// `small` makes a smaller copy with the same look, `quiet` a calmer one
// for a second button; Import uses both.

import './PopButton.css'

const PopButton = ({ onClick, title, small = false, quiet = false, children }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={'pop-button' + (small ? ' pop-button--small' : '') + (quiet ? ' pop-button--quiet' : '')}
    >
      <div className="pop-button__face">
        <span className="pop-button__label">{children}</span>
      </div>
    </button>
  )
}

export default PopButton
