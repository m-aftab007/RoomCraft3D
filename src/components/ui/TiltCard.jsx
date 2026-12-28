// A card that leans towards the mouse, like a tile on a cushion. What is
// marked with tilt__lift stands in front of it and moves a little more, which
// gives it depth. For touch and for people who asked for less motion it is a
// plain card.
//
//   to          the page it opens
//   state       passed on to that page (see AuthModal: where to go next)

import { Link } from 'react-router'
import './TiltCard.css'

const TiltCard = ({ to, state, className = '', children }) => {
  const lean = (event) => {
    if (event.pointerType !== 'mouse') return
    const card = event.currentTarget
    const box = card.getBoundingClientRect()
    card.style.setProperty('--x', (((event.clientX - box.left) / box.width) * 2 - 1).toFixed(3))
    card.style.setProperty('--y', (((event.clientY - box.top) / box.height) * 2 - 1).toFixed(3))
    card.classList.add('is-held')
  }
  const rest = (event) => {
    event.currentTarget.style.setProperty('--x', 0)
    event.currentTarget.style.setProperty('--y', 0)
    event.currentTarget.classList.remove('is-held')
  }

  return (
    <Link to={to} state={state} onPointerMove={lean} onPointerLeave={rest} className={'tilt ' + className}>
      <div className="tilt__card">{children}</div>
    </Link>
  )
}

export default TiltCard
