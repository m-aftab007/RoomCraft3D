// A button that switches between the dark and the light theme, with a circle
// of the new theme growing out of the button until it covers the screen.
//
// Based on the Animated Theme Toggler from Magic UI (https://magicui.design),
// rewritten from TypeScript to plain JSX and trimmed to what this app uses:
// only the circle shape (Magic UI also has star, hexagon and others), and our
// own <Icon> instead of the lucide-react icon library.
//
// How it works:
//   - The theme is the class "dark" on the <html> element, switched by
//     useThemeStore. index.html sets it before the page draws, from the
//     choice saved in localStorage.
//   - The browser's View Transitions API takes a picture of the page, we
//     switch the class, and the new page is revealed through a growing
//     circle (a clip-path animation on ::view-transition-new(root)).
//   - Browsers without the API simply switch the theme instantly.

import { useRef } from 'react'
import { flushSync } from 'react-dom'
import Icon from './Icon.jsx'
import useThemeStore from '../store/useThemeStore.jsx'

const AnimatedThemeToggler = ({ duration = 400, className = '' }) => {
  const isDark = useThemeStore((state) => state.theme === 'dark')
  const applyTheme = useThemeStore((state) => state.toggleTheme)
  const buttonRef = useRef(null)

  const toggleTheme = () => {
    if (!document.startViewTransition) {
      applyTheme()
      return
    }

    // the circle starts at the centre of the button...
    const w = window.innerWidth
    const h = window.innerHeight
    const { top, left, width, height } = buttonRef.current.getBoundingClientRect()
    const x = left + width / 2
    const y = top + height / 2
    // ...and must grow until it reaches the furthest corner of the window
    const radius = Math.hypot(Math.max(x, w - x), Math.max(y, h - y))

    // Everything is given in percent, not px: Chrome draws px values in the
    // wrong place on Windows screens scaled to 150% (noted in Magic UI's
    // source). A circle's percent radius is measured against hypot(w, h) / √2.
    const at = `at ${(x / w) * 100}% ${(y / h) * 100}%`
    const end = (radius / (Math.hypot(w, h) / Math.SQRT2)) * 100

    // flushSync makes React update straight away, inside the transition, so
    // the "after" picture already shows the new icon and the redrawn plan
    const transition = document.startViewTransition(() => flushSync(applyTheme))

    transition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0% ${at})`, `circle(${end}% ${at})`] },
        { duration, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }
      )
    })
  }

  return (
    <button
      type="button"
      ref={buttonRef}
      onClick={toggleTheme}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={className}
    >
      <Icon name={isDark ? 'sun' : 'moon'} className="h-4 w-4" />
      <span className="sr-only">Toggle theme</span>
    </button>
  )
}

export default AnimatedThemeToggler
