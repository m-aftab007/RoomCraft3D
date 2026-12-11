// The three steps a user goes through: draw, furnish, view in 3D.
// The steps are kept in an array so the JSX below is written once.
//
// The section animates once when it scrolls into view; the animations and
// the hover look are in HowItWorks.css. This file only says when it starts
// (the "is-visible" class) and how long each part waits (--delay).

import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon.jsx'
import './HowItWorks.css'

// waits in seconds, counted from the moment the section comes into view
const TILE_START = 0.3 // the heading has faded up a little by then
const TILE_STAGGER = 0.15
const LINE_START = 0.6
const TEXT_START = 0.9 // after the tiles have popped in
const TEXT_STAGGER = 0.1 // between number, title and text of one step
const ICON_AFTER_TILE = 0.5 // an icon moves once its tile has landed

const s = (seconds) => seconds.toFixed(2) + 's'

const steps = [
  {
    icon: 'pencil',
    title: 'Draw Your Room',
    text: 'Quickly map out walls, doors, and windows using our intuitive 2D canvas.',
  },
  {
    icon: 'sofa',
    title: 'Drag In Furniture',
    text: 'Browse the furniture library and drop items right into your plan.',
  },
  {
    icon: 'cube',
    title: 'Switch to 3D Instantly',
    text: 'Hit toggle and instantly walk through your newly designed room in full 3D.',
  },
]

// true once the element has been seen; it stays true, so it plays only once
const useSeen = () => {
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setSeen(true)
        observer.disconnect()
      },
      { threshold: 0.3 },
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  return [ref, seen]
}

const HowItWorks = () => {
  const [ref, seen] = useSeen()

  return (
    <section ref={ref} className={'how-steps bg-slate-50 py-20' + (seen ? ' is-visible' : '')}>
      <div className="mx-auto max-w-6xl px-6">
        <h2 className="how-fade-up text-center text-3xl font-bold text-slate-900">
          From empty room to finished design in minutes
        </h2>

        <div className="relative mt-12 grid gap-10 md:grid-cols-3">
          {/* the dotted line behind the tiles, from step 01 to 03 */}
          <div className="how-line" style={{ '--delay': s(LINE_START) }} aria-hidden="true" />

          {steps.map((step, i) => {
            const tile = TILE_START + i * TILE_STAGGER
            const text = (j) => ({ '--delay': s(TEXT_START + i * TILE_STAGGER + j * TEXT_STAGGER) })
            return (
              <div key={step.title} className="how-step text-center">
                <div
                  className="how-tile mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 text-blue-500"
                  style={{ '--delay': s(tile), '--icon-delay': s(tile + ICON_AFTER_TILE) }}
                >
                  <span className={'how-icon how-icon--' + step.icon}>
                    <Icon name={step.icon} />
                    {/* the short line the pencil draws */}
                    {step.icon === 'pencil' && <span className="how-pencil-line" aria-hidden="true" />}
                  </span>
                </div>
                {/* i starts at 0, so step one is shown as 01 */}
                <p className="how-fade-up how-step__number mt-4 font-mono text-xs text-blue-500" style={text(0)}>
                  0{i + 1}
                </p>
                <h3 className="how-fade-up how-step__title mt-1 text-lg font-semibold text-slate-900" style={text(1)}>
                  {step.title}
                </h3>
                <p className="how-fade-up how-step__text mx-auto mt-2 max-w-xs text-sm text-slate-500" style={text(2)}>
                  {step.text}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default HowItWorks
