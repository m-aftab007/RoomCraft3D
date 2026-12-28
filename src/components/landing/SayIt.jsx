// "Say it, and it is built": the furniture maker on the landing page. An
// example types itself into the box and is built beside it, until the visitor
// writes something of their own. Under it are the three tools of the Studio.
//
// The words are read and the piece is built in the browser, nothing is sent
// anywhere. That part needs Three.js (maker/SaidPiece.jsx), so it is loaded
// when the section comes into view. still is for devices without 3D and for
// people who asked for less motion or less data: they see a picture until
// they write something.

import { lazy, Suspense, useEffect, useState } from 'react'
import { Link } from 'react-router'
import ErrorBoundary from '../ErrorBoundary.jsx'
import Icon from '../Icon.jsx'
import useTyping from '../maker/useTyping.jsx'
import ToolCards from '../studio/ToolCards.jsx'
import useSeen from './useSeen.jsx'
import './SayIt.css'

const SaidPiece = lazy(() => import('../maker/SaidPiece.jsx'))

const examples = [
  'Blue velvet sofa, 7 feet, golden legs',
  'Round marble table for 6 people',
  'Cane armchair with a green cushion',
  'Safed almari with 4 doors and mirror',
  'Rust linen bed with a buttoned headboard',
  'Black arc floor lamp',
]
const buttons = ['Emerald chesterfield sofa', 'Safed almari with 4 doors', 'Round oak table for 6', 'Black arc floor lamp']

// the value once it has not changed for a moment
const useSettled = (value, wait) => {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), wait)
    return () => clearTimeout(timer)
  }, [value, wait])
  return settled
}

// Where a link leads for somebody who has no account yet: to the sign up
// popup first, and from there to the page
const afterSignUp = (to) => ({ to: '/signup', state: { from: to } })

const SayIt = ({ still }) => {
  const [ref, seen] = useSeen(0.15)
  const [words, setWords] = useState(null) // null until the visitor writes
  const demo = useTyping(examples, seen && !still && words === null)
  const mine = useSettled(words, 280)
  const build = words === null ? demo.last : mine
  const started = still ? Boolean(mine) : seen
  const picture = <img src="/landing/studio-models.webp" width="1100" height="760" alt="A green armchair and samples of cloth, leather, wood and brass" loading="lazy" className="h-full w-full object-contain" />

  return (
    // the id is what the "AI Studio" link in the navbar scrolls to
    <section id="studio" ref={ref} className="say">
      <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <div className="say__show">
          <div className="say__words">
            <h2 className="text-3xl leading-tight font-bold text-balance md:text-5xl">Say it, and it is built.</h2>
            <p className="mt-5 max-w-md text-slate-300">
              Describe a piece of furniture the way you would to a carpenter, in English or in Roman Urdu. It stands in
              front of you in 3D, with the size, cloth and wood you asked for.
            </p>

            <label className="say__box mt-8">
              <span className="sr-only">Describe a piece of furniture</span>
              <Icon name="wand" className="h-5 w-5 shrink-0 text-brand-300" />
              <input
                value={words ?? ''}
                maxLength={160}
                onFocus={() => setWords((now) => now ?? '')}
                onChange={(event) => setWords(event.target.value)}
                placeholder={words === null && !still ? demo.text : 'Write here, like "oak table for 8"'}
                className={words === null && !still ? 'is-demo' : ''}
              />
            </label>
          </div>
          <div className="say__chips">
            {buttons.map((example) => (
              <button key={example} type="button" onClick={() => setWords(example)} className="rounded-full border border-slate-700 px-3.5 py-1.5 text-sm text-slate-300 transition-colors hover:border-brand-400 hover:text-brand-200">
                {example}
              </button>
            ))}
          </div>

          <div className="say__stage">
            {started ? (
              <ErrorBoundary fallback={picture}>
                <Suspense fallback={still ? picture : null}>
                  <SaidPiece words={build || ''} className="absolute inset-0">
                    <Link {...afterSignUp('/studio/models#say=' + encodeURIComponent(build || ''))} className="flex shrink-0 items-center gap-1.5 rounded-xl bg-(image:--brass) px-3.5 py-2 text-sm font-semibold text-ink transition hover:bg-(image:--brass-lit)">
                      Change it
                      <Icon name="arrow" className="h-4 w-4" />
                    </Link>
                  </SaidPiece>
                </Suspense>
              </ErrorBoundary>
            ) : (
              still && picture
            )}
          </div>
        </div>

        <div className="mt-20 md:mt-28">
          <h2 className="max-w-xl text-2xl font-bold text-balance md:text-3xl">Three tools that finish each other's work</h2>
          <p className="mt-3 mb-10 max-w-xl text-slate-300">What you draw becomes a model, the model goes into a layout, and the layout opens in the editor.</p>
          <ToolCards open={afterSignUp} />
        </div>
      </div>
    </section>
  )
}

export default SayIt
