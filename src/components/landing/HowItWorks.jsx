// The three steps a user goes through: draw, furnish, view in 3D.
// The steps are kept in an array so the JSX below is written once.
//
// Each step is a large see-through card, one under the other. While the
// page scrolls, a card comes up tilted back, lies flat and stays pinned in
// the middle of the screen for a while, and tilts again as it leaves (the
// idea is from systemheuristics.com). While it is pinned, the same bedroom
// is built behind its text, a step further on each card: drawn, furnished,
// then raised into 3D (StepScene.jsx), in time with the scrolling. The
// scrolling is in useStickyStep.jsx, the styles in HowItWorks.css.

import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon.jsx'
import StepScene from './StepScene.jsx'
import useStickyStep from './useStickyStep.jsx'
import './HowItWorks.css'

const steps = [
  {
    icon: 'pencil',
    stage: 'draw',
    pin: '140vh', // drawing the outline needs more time than the others
    title: 'Draw Your Room',
    text: 'Quickly map out walls, doors, and windows using our intuitive 2D canvas.',
  },
  {
    icon: 'sofa',
    stage: 'furnish',
    title: 'Drag In Furniture',
    text: 'Browse the furniture library and drop items right into your plan.',
  },
  {
    icon: 'cube',
    stage: 'build',
    title: 'Switch to 3D Instantly',
    text: 'Hit toggle and instantly walk through your newly designed room in full 3D.',
  },
]

// degrees, at the top and bottom edge of the screen. Negative leans the
// card's top edge towards the viewer, so it looks wider than the bottom.
const MAX_TILT = -40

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

const StepCard = ({ step, number }) => {
  const [track, card, stage] = useStickyStep()
  // how far the card is from its pin, 0 while pinned
  const away = stage < 0 ? -stage : Math.max(0, stage - 1)
  // The picture starts just as the card arrives and is finished a little
  // before the pin ends, so the finished room is seen for a moment.
  const built = Math.max(0, Math.min(1, (stage + 0.1) / 0.85))

  return (
    <div ref={track} className="how-track">
      <article
        ref={card}
        className="how-card"
        style={{
          transform: `perspective(1400px) rotateX(${MAX_TILT * away}deg) scale(${1 - 0.08 * away})`,
          opacity: 0.35 + 0.65 * Math.min(1, (1 - away) * 2.5),
        }}
      >
        <div className="how-card__scene">
          <StepScene stage={step.stage} p={built} />
        </div>

        <div className="how-card__text">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-100 text-blue-500">
            <Icon name={step.icon} />
          </div>
          {/* number starts at 1, so step one is shown as 01 */}
          <p className="mt-5 text-sm font-semibold tabular-nums text-blue-500">0{number}</p>
          <h3 className="mt-1 text-2xl font-bold text-slate-900 md:text-3xl">{step.title}</h3>
          <p className="mt-3 max-w-sm text-base text-slate-600">{step.text}</p>
        </div>
      </article>
      {/* the scrolling the card stays pinned for; 80vh unless the step asks for more */}
      <div className="how-track__pin" style={step.pin && { '--pin': step.pin }} aria-hidden="true" />
    </div>
  )
}

const HowItWorks = () => {
  const [ref, seen] = useSeen()

  return (
    <section ref={ref} className={'how-steps bg-slate-50 py-20' + (seen ? ' is-visible' : '')}>
      <div className="mx-auto max-w-6xl px-6">
        <h2 className="how-fade-up text-center text-3xl font-bold text-slate-900">
          From empty room to finished design in minutes
        </h2>

        <div className="mx-auto mt-14 flex max-w-5xl flex-col gap-10">
          {steps.map((step, i) => (
            <StepCard key={step.title} step={step} number={i + 1} />
          ))}
        </div>
      </div>
    </section>
  )
}

export default HowItWorks
