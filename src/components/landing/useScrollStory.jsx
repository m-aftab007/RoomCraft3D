// Scrolling as a story: turns how far a pinned section was scrolled into a
// moment p, from 0 to `last` (see RoomStory.jsx).
//
// The section (track) is much taller than the screen, and its first child
// stays pinned while the rest of it scrolls past. A mouse wheel jumps about
// 100 pixels at a time. So that the picture does not jump with it, p glides
// towards where the page really is.
//
// p is written as the CSS variable --moment to everything in the section that
// has the attribute data-moves, and handed to onMove, for the 3D scene. React
// only hears about it when another chapter begins, so nothing is redrawn on
// every frame.
//
// stops are for the still version, which has one picture for each chapter and
// nothing in between: p jumps from one stop to the next.

import { useCallback, useEffect, useRef, useState } from 'react'

const GLIDE = 110 // ms: after this long, two thirds of the way are done

// starts: the moments at which the chapters begin, in order. Returns
// [track, chapter, goTo]: a ref for the section, the number of the chapter
// (0 is before the first one), and a function that scrolls to a moment.
const useScrollStory = ({ last, starts, stops, onMove }) => {
  const track = useRef(null)
  const move = useRef(onMove)
  const [chapter, setChapter] = useState(0)

  useEffect(() => {
    move.current = onMove
  }, [onMove])

  useEffect(() => {
    const section = track.current
    const moving = section.querySelectorAll('[data-moves]')
    let frame = 0
    let before = 0
    let p = null // null until the page was measured once

    const goal = () => {
      const pinned = section.firstElementChild
      const way = section.offsetHeight - pinned.offsetHeight
      const scrolled = parseFloat(getComputedStyle(pinned).top) - section.getBoundingClientRect().top
      return last * Math.max(0, Math.min(1, scrolled / way))
    }
    const step = (now) => {
      const reached = goal()
      const chapterAt = (moment) => starts.filter((start) => moment >= start).length
      const to = stops ? stops[chapterAt(reached)] : reached
      const gone = Math.min(50, now - before)
      before = now
      p = p === null || stops || Math.abs(to - p) < 0.0006 ? to : p + (to - p) * (1 - Math.exp(-gone / GLIDE))
      for (const each of moving) each.style.setProperty('--moment', p.toFixed(4))
      move.current(p)
      setChapter(chapterAt(p)) // React skips the redraw when it is the same
      frame = p === to ? 0 : requestAnimationFrame(step)
    }
    const wake = () => {
      if (frame) return
      before = performance.now()
      frame = requestAnimationFrame(step)
    }

    wake()
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', wake)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', wake)
    }
  }, [last, starts, stops])

  const goTo = useCallback(
    (moment) => {
      const section = track.current
      const pinned = section.firstElementChild
      const top = window.scrollY + section.getBoundingClientRect().top - parseFloat(getComputedStyle(pinned).top)
      window.scrollTo({ top: top + ((section.offsetHeight - pinned.offsetHeight) * moment) / last })
    },
    [last],
  )

  return [track, chapter, goTo]
}

export default useScrollStory
