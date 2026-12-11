// True once the element has scrolled into view; it stays true, so an
// entrance animation plays only once. Used by the steps (HowItWorks.jsx)
// and the audience section (Audience.jsx).
//
// threshold: how much of the element must be on screen, from 0 to 1.

import { useEffect, useRef, useState } from 'react'

const useSeen = (threshold = 0.3) => {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setSeen(true)
        observer.disconnect()
      },
      { threshold },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [threshold])

  return [ref, seen]
}

export default useSeen
