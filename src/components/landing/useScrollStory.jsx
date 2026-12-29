// Scrolling as a story: turns how far a pinned section was scrolled into a
// moment p (see RoomStory.jsx).
//
// The section (track) is much taller than the screen, and its first child
// stays pinned while the rest of it scrolls past. A mouse wheel jumps about
// 100 pixels at a time. So that the picture does not jump with it, the story
// glides towards where the page really is. It starts gently, like something
// with weight, and it has a highest speed: after a hard push on the wheel it
// follows calmly instead of racing through.
//
// p is written as the CSS variable --moment to everything in the section that
// has the attribute data-moves, and handed to onMove, for the 3D scene. React
// only hears about it when another chapter begins, so nothing is redrawn on
// every frame.
//
// stops are for the still version, which has one picture for each chapter and
// nothing in between: p jumps from one stop to the next.

import { useCallback, useEffect, useRef, useState } from 'react'

const GLIDE = 340 // ms: after this long, two thirds of the way are done
const WEIGHT = 85 // ms to pick up speed; a quarter of GLIDE, more would overshoot
const FASTEST = 0.00055 // of the length of a chapter, in one ms
const FAR = 1.8 // chapters: when it is further behind than this it may hurry

// way: which moment belongs to which place of the scrolling (storyChapters.jsx).
// starts: the moments at which the chapters begin, in order. Returns
// [track, chapter, goTo]: a ref for the section, the number of the chapter
// (0 is before the first one), and a function that scrolls to a moment.
const useScrollStory = ({ way, starts, stops, onMove }) => {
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
    let speed = 0 // chapters in one ms
    let place = null // how far the story is; null until the page was measured once

    const goal = () => {
      const pinned = section.firstElementChild
      const long = section.offsetHeight - pinned.offsetHeight
      const scrolled = parseFloat(getComputedStyle(pinned).top) - section.getBoundingClientRect().top
      return way.length * Math.max(0, Math.min(1, scrolled / long))
    }
    const step = (now) => {
      const reached = goal()
      const chapterAt = (moment) => starts.filter((start) => moment >= start).length
      const to = stops ? stops[chapterAt(way.momentAt(reached))] : reached
      const gone = Math.min(50, now - before)
      before = now
      const behind = place === null || stops ? 0 : to - place
      if (Math.abs(behind) < 0.0006) {
        place = to
        speed = 0
      } else {
        const most = FASTEST * Math.max(1, (behind / FAR) ** 2)
        const wanted = Math.max(-most, Math.min(most, behind / GLIDE))
        speed += (wanted - speed) * (1 - Math.exp(-gone / WEIGHT))
        place += speed * gone
      }
      const p = way.momentAt(place)
      for (const each of moving) each.style.setProperty('--moment', p.toFixed(4))
      move.current(p)
      setChapter(chapterAt(p)) // React skips the redraw when it is the same
      frame = place === to ? 0 : requestAnimationFrame(step)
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
  }, [way, starts, stops])

  const goTo = useCallback(
    (moment) => {
      const section = track.current
      const pinned = section.firstElementChild
      const top = window.scrollY + section.getBoundingClientRect().top - parseFloat(getComputedStyle(pinned).top)
      window.scrollTo({ top: top + ((section.offsetHeight - pinned.offsetHeight) * way.placeOf(moment)) / way.length })
    },
    [way],
  )

  return [track, chapter, goTo]
}

export default useScrollStory
