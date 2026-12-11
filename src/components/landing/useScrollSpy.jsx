// Which section of the landing page is being read, for the navbar's
// underline (Navbar.jsx). Gives the index, in `ids`, of the last section
// whose top has scrolled above a line 35% down the screen. At the very
// bottom of the page it is always the last one, because the footer is too
// short to ever reach that line.
//
// It is worked out on every scroll, at most once per frame, and only
// causes a redraw when the answer changes.

import { useEffect, useState } from 'react'

const LINE = 0.35 // where the reading line is, as a share of the screen

const useScrollSpy = (ids) => {
  const [active, setActive] = useState(0)

  useEffect(() => {
    let frame = 0
    const check = () => {
      frame = 0
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      let found = 0
      if (atBottom) {
        found = ids.length - 1
      } else {
        ids.forEach((id, i) => {
          const section = document.getElementById(id)
          if (section && section.getBoundingClientRect().top <= window.innerHeight * LINE) found = i
        })
      }
      setActive(found) // React skips the redraw when it is the same
    }
    const later = () => {
      if (!frame) frame = requestAnimationFrame(check)
    }

    later() // once at the start, for where the page already is
    window.addEventListener('scroll', later, { passive: true })
    window.addEventListener('resize', later)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', later)
      window.removeEventListener('resize', later)
    }
  }, [ids])

  return active
}

export default useScrollSpy
