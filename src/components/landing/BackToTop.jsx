// A small round button in the bottom right corner that takes you back to the
// top of the landing page. It shows up once you have scrolled down a bit, and
// a brass ring around it fills up as you scroll, so it doubles as a progress
// bar for the page.
//
// The ring is set through a CSS variable on scroll (no re-render per frame);
// only "shown or not" is React state.

import { useEffect, useRef, useState } from 'react'
import './BackToTop.css'

const SHOW_AFTER = 600 // pixels scrolled before the button appears
const RING = 2 * Math.PI * 21 // length of the ring's circle (r = 21)

const BackToTop = () => {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const most = document.documentElement.scrollHeight - window.innerHeight
      const done = most > 0 ? window.scrollY / most : 0
      ref.current.style.setProperty('--left', RING * (1 - done))
      setShown(window.scrollY > SHOW_AFTER)
    }
    // at most one update per frame
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  const goUp = () => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' })
  }

  return (
    <button
      ref={ref}
      type="button"
      onClick={goUp}
      aria-label="Back to top"
      tabIndex={shown ? 0 : -1}
      className={'back-to-top' + (shown ? ' is-shown' : '')}
    >
      <svg viewBox="0 0 48 48" className="back-to-top-ring" aria-hidden="true">
        <circle cx="24" cy="24" r="21" className="back-to-top-track" />
        <circle cx="24" cy="24" r="21" className="back-to-top-fill" style={{ strokeDasharray: RING }} />
      </svg>
      <svg viewBox="0 0 24 24" className="back-to-top-arrow" aria-hidden="true">
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  )
}

export default BackToTop
