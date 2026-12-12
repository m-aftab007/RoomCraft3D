// GridGlow: a faint blue grid behind a whole page that lights up in a soft
// circle around the mouse, the same effect as the landing page's footer
// (see Footer.css). Used on My Projects.
//
// It is fixed to the window, so it stays put while the page scrolls, and it
// never catches clicks. The page it sits in needs "isolate", so the grid
// (z-index -1) is drawn above the page's background but below its content.
// The looks are in GridGlow.css.

import { useEffect, useRef } from 'react'
import './GridGlow.css'

const GridGlow = () => {
  const ref = useRef(null)

  // the mouse position goes into --mx / --my, which the CSS reads. Setting
  // them on the element directly does not re-render React on every move.
  useEffect(() => {
    const follow = (event) => {
      ref.current.style.setProperty('--mx', event.clientX + 'px')
      ref.current.style.setProperty('--my', event.clientY + 'px')
    }
    window.addEventListener('mousemove', follow)
    return () => window.removeEventListener('mousemove', follow)
  }, [])

  return (
    <div ref={ref} className="grid-glow" aria-hidden="true">
      <div className="grid-glow__grid" />
      <div className="grid-glow__grid grid-glow__grid--lit" />
    </div>
  )
}

export default GridGlow
