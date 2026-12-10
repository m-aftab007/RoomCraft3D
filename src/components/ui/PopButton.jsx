// From Uiverse.io by augustin_4687 - https://uiverse.io/augustin_4687/modern-husky-6
// MIT License, Copyright (c) augustin_4687 (Augustin Hiebel)
//
// The yellow "New project" button on My Projects. The styles are in
// PopButton.css; the text (and an icon, if wanted) is passed as children.

import './PopButton.css'

const PopButton = ({ onClick, children }) => {
  return (
    <button type="button" onClick={onClick} className="pop-button">
      <div className="pop-button__face">
        <span className="pop-button__label">{children}</span>
      </div>
    </button>
  )
}

export default PopButton
