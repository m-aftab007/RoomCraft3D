// Scroll position for one pinned step card on the landing page
// (HowItWorks.jsx).
//
// Each card sits in a tall "track". While the track scrolls past, the card
// first comes up the screen, then stays pinned in the middle (CSS sticky)
// for a stretch of scrolling while its picture builds, and then leaves.
// The page still scrolls normally; the card only stays longer.
//
// All of that is one number, `stage`:
//   -1 .. 0   coming up, from the bottom edge of the screen to its pin
//    0 .. 1   pinned: how far the scrolling has got through the pin
//    1 .. 2   leaving, from its pin to off the top of the screen
//
// A mouse wheel scrolls in jumps of about 100 pixels. So that the picture
// does not jump with it, `stage` glides towards where the page really is,
// a part of the way on every frame.
//
// People who ask their system for less motion get a fixed 0.9: the card
// lies flat with its picture finished.

import { useEffect, useRef, useState } from 'react'

const GLIDE = 0.14 // how much of the way it moves each frame

const clamp = (n) => Math.max(0, Math.min(1, n))

const useStickyStep = () => {
  const track = useRef(null)
  const card = useRef(null)
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [stage, setStage] = useState(reduced ? 0.9 : -1)

  useEffect(() => {
    if (reduced) return
    let frame = 0
    let shown = null // the stage on screen now; null until first measured

    // where the page really is, as a stage
    const target = () => {
      const box = track.current.getBoundingClientRect()
      const cardHeight = card.current.offsetHeight // not changed by the tilt
      const pin = parseFloat(getComputedStyle(card.current).top) // the sticky top
      const pinLength = box.height - cardHeight
      const scrolled = pin - box.top // how far the track has gone past the pin
      if (scrolled < 0) return -clamp(-scrolled / (window.innerHeight - pin))
      if (scrolled <= pinLength) return scrolled / pinLength
      return 1 + clamp((scrolled - pinLength) / (pin + cardHeight))
    }

    const step = () => {
      const goal = target()
      shown = shown === null ? goal : shown + (goal - shown) * GLIDE
      if (Math.abs(goal - shown) < 0.001) shown = goal
      setStage(shown)
      // keep gliding until it has arrived
      frame = shown === goal ? 0 : requestAnimationFrame(step)
    }
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step)
    }

    wake() // once at the start, for where the page already is
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', wake)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', wake)
    }
  }, [reduced])

  return [track, card, stage]
}

export default useStickyStep
