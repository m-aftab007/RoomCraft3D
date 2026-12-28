// The top of the landing page: a real 3D room that tells what the app does.
//
// It starts with the finished room beside the headline. Scrolling takes the
// room apart until only its floor plan is left, and then a pencil draws the
// plan, the walls come up from the lines, the furniture lands, everything
// changes its style, and the visitor walks in through the door.
//
// This file has the words, the layout and the ruler that shows how far the
// story is. The room itself is drawn by three/storyRoom.jsx, which is loaded
// after the page is on the screen. Until it is ready there is a picture of
// the first moment in exactly the same place.
//
// The still version tells the same story with a picture for each chapter. It
// is for devices that cannot draw 3D and for people who asked for less motion
// or less data. tools/makeLanding.jsx makes all of these pictures.

import { useEffect, useRef, useState } from 'react'
import chapters, { LAST, evenly, slowDrawing } from '../../data/storyChapters.jsx'
import Icon from '../Icon.jsx'
import FillButton from '../ui/FillButton.jsx'
import GlowButton from '../ui/GlowButton.jsx'
import DemoVideo from './DemoVideo.jsx'
import useScrollStory from './useScrollStory.jsx'
import './RoomStory.css'

const starts = chapters.map(({ at, hold }) => at - hold)
const stops = [0, ...chapters.map(({ at }) => at)]
// one for the start and one for each chapter
const pictures = ['room', 'story-plan', 'story-walls', 'story-furniture', 'story-style', 'story-inside']

// still: show pictures instead of the 3D room. onFail is called when the 3D
// room cannot be shown after all.
const RoomStory = ({ still, onFail }) => {
  const [demoOpen, setDemoOpen] = useState(false)
  const [ready, setReady] = useState(false)
  const view = useRef(null)
  const spot = useRef(null)
  const story = useRef(null)
  const moment = useRef(0)
  const way = still ? evenly : slowDrawing
  const [track, chapter, goTo] = useScrollStory({
    way,
    starts,
    stops: still ? stops : undefined,
    onMove: (p) => {
      moment.current = p
      story.current?.at(p)
    },
  })

  // the pictures are fetched one chapter ahead, not all at once
  const [seen, setSeen] = useState(0)
  if (chapter > seen) setSeen(chapter)

  useEffect(() => {
    if (still) return
    const stop = new AbortController()
    const load = async () => {
      try {
        const { default: createStory } = await import('../../three/storyRoom.jsx')
        const made = await createStory(view.current, spot.current, stop)
        if (stop.signal.aborted) return made?.dispose()
        story.current = made
        made.at(moment.current)
        setReady(true)
      } catch (error) {
        if (!stop.signal.aborted) onFail(error)
      }
    }
    // the words and the picture first, the 3D right after
    const timer = setTimeout(load, 200)
    return () => {
      stop.abort()
      clearTimeout(timer)
      story.current?.dispose()
      story.current = null
    }
  }, [still, onFail])

  // the room turns a little with the mouse
  const look = (event) => {
    if (event.pointerType !== 'mouse') return
    const box = event.currentTarget.getBoundingClientRect()
    story.current?.look(((event.clientX - box.left) / box.width) * 2 - 1, ((event.clientY - box.top) / box.height) * 2 - 1)
  }

  return (
    <section ref={track} className={'story' + (still ? ' is-still' : '')} style={{ '--last': LAST, '--length': way.length }}>
      <div className="story__stage" onPointerMove={look}>
        <div ref={view} className={'story__view' + (ready ? ' is-ready' : '')}>
          <div ref={spot} data-moves className="story__spot">
            {pictures.slice(0, still ? -1 : 1).map(
              (name, i) =>
                i <= seen + 1 && (
                  <img
                    key={name}
                    src={`/landing/${name}.webp`}
                    width="1500"
                    height="1500"
                    alt=""
                    fetchPriority={i === 0 ? 'high' : 'auto'}
                    className={'story__poster' + (i === chapter ? ' is-shown' : '')}
                  />
                ),
            )}
          </div>
          {still && seen >= pictures.length - 2 && (
            <img src={`/landing/${pictures.at(-1)}.webp`} alt="" className={'story__inside' + (chapter === pictures.length - 1 ? ' is-shown' : '')} />
          )}
        </div>
        <div data-moves className="story__shade" />

        <div className="story__words">
          <div data-moves className="story__hero" inert={chapter > 0}>
            <h1 className="leading-[1.08] font-bold">
              {/* nowrap keeps "in 3D." together when the headline wraps */}
              Design your room <span className="whitespace-nowrap">in 3D.</span>
              <span className="block text-brand-400">Right in your browser.</span>
            </h1>
            <p className="mt-5 max-w-md text-slate-300">
              Draw your floor plan, drag in furniture, and switch between 2D and 3D instantly. Built for precise spatial
              planning.
            </p>
            {/* items-center keeps the two buttons lined up, they differ in height */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <GlowButton to="/signup">Start Designing Free</GlowButton>
              <FillButton onClick={() => setDemoOpen(true)}>
                <Icon name="play" className="h-4 w-4" />
                Watch Demo
              </FillButton>
            </div>
            <p className="story__whom mt-8 text-sm text-slate-400">Built for Pakistan's furniture retail industry</p>
          </div>

          {chapters.map(({ at, hold, label, title, text }, i) => (
            <div key={label} data-moves className="story__chapter" style={{ '--at': at, '--hold': hold }}>
              <h2 className="leading-[1.12] font-bold text-balance">{title}</h2>
              <p className="mt-4 max-w-sm text-slate-200">{text}</p>
              {i === chapters.length - 1 && (
                <div className="mt-7 inline-block" inert={chapter < chapters.length}>
                  <GlowButton to="/signup">Start Designing Free</GlowButton>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* a tape measure that comes out as the page is scrolled */}
        <nav aria-label="Chapters" className="story__ruler">
          <div data-moves className="story__tape" />
          <button type="button" onClick={() => goTo(0)} aria-current={chapter === 0 ? 'true' : undefined} style={{ '--at': 0 }}>
            Scroll
          </button>
          {chapters.map(({ at, label }, i) => (
            <button key={label} type="button" onClick={() => goTo(at)} aria-current={chapter === i + 1 ? 'true' : undefined} style={{ '--at': at }}>
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* where the "How it works" link of the navbar goes */}
      <div id="how-it-works" className="story__draw" style={{ '--at': way.placeOf(chapters[0].at) }} />
      <DemoVideo open={demoOpen} onClose={() => setDemoOpen(false)} />
    </section>
  )
}

export default RoomStory
