// The clock of a scene in the small editor window (EditorPreview.jsx).
//
//   state     'plays'; 'waits', and it goes on later where it was; or 'off',
//             and the next time it starts from the beginning
//   seconds   how long one round is
//   frame     called before every picture, with the second the round is at
//   onTime    called with how far the round is, from 0 to 1. After 1 the next
//             round begins.
//
// For people who asked for less motion nothing plays: `frame` is called once
// with the last second and `true`, so the scene simply shows how it ends.
//
// along(path, second) is where the pointer is by then. A path is a list of
// [second, x, y]; between two of them it starts and stops softly, like a hand.
// pointAt puts it there: x and y are parts of the window, from 0 to 1.

import { useEffect, useRef } from 'react'

export const along = (path, second) => {
  const next = path.findIndex(([at]) => at > second)
  if (next < 0) return path.at(-1).slice(1)
  if (next === 0) return path[0].slice(1)
  const [[from, x0, y0], [to, x1, y1]] = [path[next - 1], path[next]]
  const t = (second - from) / (to - from)
  const soft = t * t * (3 - 2 * t)
  return [x0 + (x1 - x0) * soft, y0 + (y1 - y0) * soft]
}

export const pointAt = (pointer, x, y, { held = false, hidden = false, carries = false }) => {
  // the window is 16 by 9, and a cqw is a hundredth of its width
  pointer.style.transform = `translate(${(x * 100).toFixed(2)}cqw, ${(y * 56.25).toFixed(2)}cqw)`
  Object.assign(pointer.dataset, { held, hidden, carries })
}

const usePlay = ({ state, onTime }, seconds, frame) => {
  const second = useRef(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      frame(seconds, true)
      return
    }
    if (state === 'off') second.current = 0
    frame(second.current)
    if (state !== 'plays') return

    let next = 0
    let before = 0
    const tick = (now) => {
      // a page that was in the background does not catch up on lost time
      second.current += before ? Math.min((now - before) / 1000, 0.1) : 0
      before = now
      onTime?.(Math.min(1, second.current / seconds))
      if (second.current >= seconds) second.current = 0
      frame(second.current)
      next = requestAnimationFrame(tick)
    }
    next = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(next)
  }, [state, onTime, seconds, frame])
}

export default usePlay
