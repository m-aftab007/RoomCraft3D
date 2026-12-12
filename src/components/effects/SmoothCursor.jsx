// SmoothCursor: replaces the mouse pointer with an arrow that glides after
// the mouse on a spring, turns to point the way the mouse is moving, and
// shrinks a little while moving fast.
//
// Based on the Smooth Cursor from Magic UI (https://magicui.design). Their
// version uses the "motion" animation library for its springs. This one does
// the springs itself (the spring() helper below), so the app needs no extra
// package for one effect. The arrow drawing is theirs.
//
// Over something clickable (a link, a button) the arrow turns into a
// pointing hand, which stands upright instead of turning. When the mouse
// leaves the browser window (to the tabs or the taskbar) the arrow hides,
// so there are never two pointers on screen, and it comes back on return.
//
// It switches itself off on touch screens (no mouse to follow) and for users
// who asked their system for less motion; they keep the normal pointer.

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const DESKTOP_POINTER = '(any-hover: hover) and (any-pointer: fine)'
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

// A spring pulls `value` towards `target`: the further away it is, the harder
// it pulls (stiffness), and damping brakes it so it does not wobble forever.
// One call moves it forward by dt seconds. The time is cut into small steps,
// because a big step can make a stiff spring overshoot and fly off.
const spring = (s, dt, stiffness, damping) => {
  const steps = Math.ceil(dt / (1 / 240))
  const h = dt / steps
  for (let i = 0; i < steps; i++) {
    s.velocity += (stiffness * (s.target - s.value) - damping * s.velocity) * h
    s.value += s.velocity * h
  }
}

const isResting = (s) => Math.abs(s.target - s.value) < 0.01 && Math.abs(s.velocity) < 0.01

// the arrow, from Magic UI: black with a white outline and a soft shadow
const CursorArrow = () => (
  <svg width={25} height={27} viewBox="0 0 50 54" fill="none">
    <g filter="url(#smooth-cursor-shadow)">
      <path
        d="M42.6817 41.1495L27.5103 6.79925C26.7269 5.02557 24.2082 5.02558 23.3927 6.79925L7.59814 41.1495C6.75833 42.9759 8.52712 44.8902 10.4125 44.1954L24.3757 39.0496C24.8829 38.8627 25.4385 38.8627 25.9422 39.0496L39.8121 44.1954C41.6849 44.8902 43.4884 42.9759 42.6817 41.1495Z"
        fill="black"
      />
      <path
        d="M43.7146 40.6933L28.5431 6.34306C27.3556 3.65428 23.5772 3.69516 22.3668 6.32755L6.57226 40.6778C5.3134 43.4156 7.97238 46.298 10.803 45.2549L24.7662 40.109C25.0221 40.0147 25.2999 40.0156 25.5494 40.1082L39.4193 45.254C42.2261 46.2953 44.9254 43.4347 43.7146 40.6933Z"
        stroke="white"
        strokeWidth={2.25825}
      />
    </g>
    <defs>
      <filter id="smooth-cursor-shadow" x="0" y="0" width="50" height="54" filterUnits="userSpaceOnUse">
        <feDropShadow dx="0" dy="2.25825" stdDeviation="2.25825" floodOpacity="0.08" />
      </filter>
    </defs>
  </svg>
)

// What counts as clickable: the hand shows over these
const CLICKABLE =
  'a[href], button:not(:disabled), [role="button"], [role="tab"], [role="menuitem"], select, summary, label'

// The pointing hand, drawn for this project in the arrow's style: black
// with a white outline and the same soft shadow. Back to front: the three
// folded fingers, the raised index finger, then the palm and thumb over
// their roots, whose white edge marks where the fingers start.
// The tip of the index finger is the point that clicks; see HAND_OFFSET.
const CursorHand = () => (
  <svg width={26} height={28} viewBox="0 0 32 34" fill="black" stroke="white" strokeWidth={1.6} strokeLinejoin="round">
    <g filter="url(#smooth-cursor-shadow)">
      <rect x="22.5" y="13.5" width="4" height="8" rx="2" />
      <rect x="18.5" y="12" width="4" height="9" rx="2" />
      <rect x="14.5" y="10.5" width="4" height="10" rx="2" />
      <rect x="10.5" y="3" width="4.5" height="16" rx="2.25" />
      <path d="M10.5 15.5h16v6.5a8.5 8.5 0 0 1-8.5 8.5h-2.4a7.5 7.5 0 0 1-6-3l-5-6.4a2.2 2.2 0 0 1 3.3-2.9l2.6 2.8z" />
    </g>
  </svg>
)

// Where the hand sits in the 25 x 27 box that is centred on the mouse, so
// that its finger tip (12.75, 3 in the drawing, scaled to 26 px) lands on
// the mouse point: the box centre (12.5, 13.5) minus the tip (10.4, 2.5).
const HAND_OFFSET = { left: 2.1, top: 11 }

const SmoothCursor = () => {
  const arrowRef = useRef(null)
  const pointerRef = useRef(null) // the arrow drawing alone, which turns
  const handRef = useRef(null)
  const [enabled, setEnabled] = useState(false)

  // only for a real mouse, and only if the user is fine with motion
  useEffect(() => {
    const pointer = window.matchMedia(DESKTOP_POINTER)
    const reduced = window.matchMedia(REDUCED_MOTION)
    const update = () => setEnabled(pointer.matches && !reduced.matches)
    update()
    pointer.addEventListener('change', update)
    reduced.addEventListener('change', update)
    return () => {
      pointer.removeEventListener('change', update)
      reduced.removeEventListener('change', update)
    }
  }, [])

  useEffect(() => {
    if (!enabled) return
    const arrow = arrowRef.current
    const pointer = pointerRef.current
    const hand = handRef.current

    // The arrow is moved by writing its transform directly, many times a
    // second. Going through React state would render the component on every
    // frame for nothing, since only this one style changes.
    const x = { value: 0, target: 0, velocity: 0 }
    const y = { value: 0, target: 0, velocity: 0 }
    const angle = { value: 0, target: 0, velocity: 0 }
    const size = { value: 1, target: 1, velocity: 0 }
    let last = { x: 0, y: 0, time: 0 }
    let started = false
    let frame = 0
    let previousTime = 0
    let shrinkTimer = 0
    let overClickable = false

    // the box moves and shrinks; only the arrow inside it turns, so the hand
    // always stands upright
    const draw = () => {
      arrow.style.transform = `translate(${x.value}px, ${y.value}px) translate(-50%, -50%) scale(${size.value})`
      pointer.style.transform = `rotate(${angle.value}deg)`
    }

    // swaps the arrow for the hand and back, with a quick fade (the CSS
    // transition on both drawings)
    const showHand = (on) => {
      if (on === overClickable) return
      overClickable = on
      pointer.style.opacity = on ? '0' : '1'
      hand.style.opacity = on ? '1' : '0'
    }

    const tick = (time) => {
      const dt = Math.min((time - previousTime) / 1000, 1 / 30)
      previousTime = time
      // the numbers are Magic UI's spring settings
      spring(x, dt, 400, 45)
      spring(y, dt, 400, 45)
      spring(angle, dt, 300, 60)
      spring(size, dt, 500, 35)
      draw()
      // stop the loop once everything has settled, the next move starts it again
      const settled = [x, y, angle, size].every(isResting)
      frame = settled ? 0 : requestAnimationFrame(tick)
    }

    // starts the animation loop if it is not already running
    const wake = () => {
      if (frame) return
      previousTime = performance.now()
      frame = requestAnimationFrame(tick)
    }

    const onMove = (e) => {
      if (e.pointerType === 'touch') return
      const now = performance.now()

      if (!started) {
        // the first time, put the arrow straight under the mouse instead of
        // letting it fly in from the corner
        x.value = e.clientX
        y.value = e.clientY
        x.velocity = 0
        y.velocity = 0
        arrow.style.opacity = '1'
        started = true
      }

      // Turn the arrow towards where the mouse is heading. The angle keeps
      // adding up instead of jumping from 180 to -180, otherwise the arrow
      // would spin all the way round when the direction crosses that line.
      const dx = e.clientX - last.x
      const dy = e.clientY - last.y
      const speed = Math.hypot(dx, dy) / Math.max(now - last.time, 1)
      if (speed > 0.1) {
        const heading = (Math.atan2(dy, dx) * 180) / Math.PI + 90
        let turn = heading - (angle.target % 360)
        turn = (((turn % 360) + 540) % 360) - 180 // the short way round, -180 to 180
        angle.target += turn

        // shrink a little while moving, and grow back once the mouse rests
        size.target = 0.95
        clearTimeout(shrinkTimer)
        shrinkTimer = setTimeout(() => {
          size.target = 1
          wake()
        }, 150)
      }

      // back from outside the window: show the pointer again
      arrow.style.opacity = '1'
      showHand(Boolean(e.target.closest?.(CLICKABLE)))

      last = { x: e.clientX, y: e.clientY, time: now }
      x.target = e.clientX
      y.target = e.clientY
      wake()
    }

    // hide the real pointer everywhere while this one is shown (see index.css)
    document.documentElement.classList.add('smooth-cursor-on')
    window.addEventListener('pointermove', onMove, { passive: true })

    // The mouse left the window (relatedTarget is null when the pointer goes
    // to nothing inside the page) or the window lost focus: hide the arrow,
    // because the system's own pointer takes over out there.
    // started = false makes the next move put the arrow straight under the
    // mouse, instead of gliding over from where it left the window
    const hide = () => {
      arrow.style.opacity = '0'
      started = false
    }
    const onOut = (e) => {
      if (!e.relatedTarget) hide()
    }
    document.addEventListener('pointerout', onOut)
    window.addEventListener('blur', hide)

    return () => {
      document.documentElement.classList.remove('smooth-cursor-on')
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerout', onOut)
      window.removeEventListener('blur', hide)
      cancelAnimationFrame(frame)
      clearTimeout(shrinkTimer)
    }
  }, [enabled])

  if (!enabled) return null

  // fixed at the top left corner and moved by its transform. It starts hidden
  // until the mouse first moves, and never catches clicks.
  // createPortal puts the arrow straight into <body>, outside the page.
  // Otherwise a page with its own layer (My Projects uses "isolate") would
  // keep it below the popups, which are added to <body> on top of the page.
  return createPortal(
    <div
      ref={arrowRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-100 opacity-0 will-change-transform"
    >
      <div ref={pointerRef} className="transition-opacity duration-100">
        <CursorArrow />
      </div>
      <div ref={handRef} className="absolute opacity-0 transition-opacity duration-100" style={HAND_OFFSET}>
        <CursorHand />
      </div>
    </div>,
    document.body,
  )
}

export default SmoothCursor
