// What makes the log in popup behave like a real dialog:
//   - the page behind it stops scrolling (and does not jump sideways when
//     its scrollbar goes away)
//   - Tab and Shift+Tab go round the popup's buttons and fields only
//   - Esc closes it
//   - when it closes, focus goes back to whatever opened it (the navbar's
//     "Log In" button, for example)
//
// ref is the dialog element, onClose is called on Esc.

import { useEffect, useRef } from 'react'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'

const useDialog = (ref, onClose) => {
  // the latest onClose, so the effect below only runs once
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    const opener = document.activeElement
    const body = document.body
    const gap = window.innerWidth - document.documentElement.clientWidth
    body.style.overflow = 'hidden'
    body.style.paddingRight = gap + 'px'

    const onKey = (event) => {
      if (event.key === 'Escape') return closeRef.current()
      if (event.key !== 'Tab') return

      const items = [...ref.current.querySelectorAll(FOCUSABLE)]
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      // from the last item forward goes to the first, and back the other way
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      } else if (!ref.current.contains(document.activeElement)) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)

    return () => {
      document.removeEventListener('keydown', onKey)
      body.style.overflow = ''
      body.style.paddingRight = ''
      if (opener?.isConnected) opener.focus({ preventScroll: true })
    }
  }, [ref])
}

export default useDialog
