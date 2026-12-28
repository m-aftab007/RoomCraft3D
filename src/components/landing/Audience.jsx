// "Built for everyone who plans a room" section with two tabs,
// one for homeowners and one for designers and retailers.
//
// Which tab is open is kept in useState. This is only a display choice of
// this one section, not room data, so it does not belong in the Zustand store.
//
// It comes alive once it scrolls into view: the text slides in from the
// left and the editor window from the right. The window plays the scene of
// the open tab (EditorPreview.jsx), and a thin bar along the tab shows how
// far it is. At its end the other tab opens by itself, unless the mouse is
// over the section: then somebody is still reading. A brass pill slides
// between the tabs, the text rises in line by line and the ticks draw
// themselves. The styles are in Audience.css.

import { useCallback, useRef, useState } from 'react'
import Icon from '../Icon.jsx'
import EditorPreview from './EditorPreview.jsx'
import useSeen from './useSeen.jsx'
import './Audience.css'

const audiences = [
  {
    tab: 'For Homeowners',
    short: 'Homeowners', // on a phone
    scene: 'home',
    title: 'Visualize your dream space before buying a single item.',
    text: 'Stop guessing if that sofa will fit. RoomCraft3D gives you the confidence to design your space accurately, helping you avoid costly mistakes and endless returns.',
    points: [
      'Measure twice, buy once with exact dimensional modeling.',
      'Try different layouts without moving heavy furniture.',
      'See the room in 3D with real-time shadows before you buy.',
    ],
  },
  {
    tab: 'For Designers & Retailers',
    short: 'Professionals',
    scene: 'design',
    title: 'Give your clients a plan they can open in a browser.',
    text: 'Replace separate drawing and rendering tools with one web page. Plan the room with your client and send them the result, with nothing to install on either side.',
    points: [
      'Share a layout as a link that opens on any device.',
      'Swap fabrics, wood finishes, and wall colors on the spot.',
      'Wall lengths and total floor area are shown as you draw.',
    ],
  },
]

// the wait before each line of the text rises in, in seconds
const delay = (step) => ({ '--delay': `${0.08 * step}s` })

const Audience = () => {
  // index of the open tab in the audiences array
  const [active, setActive] = useState(0)
  const [ref, seen] = useSeen(0.25)
  const bar = useRef(null)
  const audience = audiences[active]

  // how far the scene is, from 0 to 1. It comes with every picture, so it is
  // set straight on the bar and not kept as state.
  const onTime = useCallback(
    (part) => {
      bar.current.style.transform = `scaleX(${part})`
      if (part === 1 && !ref.current.matches(':hover')) setActive((i) => (i + 1) % audiences.length)
    },
    [ref],
  )

  return (
    <section id="who-its-for" ref={ref} className={'audience scroll-mt-14 bg-page py-24' + (seen ? ' is-visible' : '')}>
      <div className="mx-auto max-w-6xl px-6">
        <div className="audience-head text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-3 py-1 text-xs font-semibold text-brand-700">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />
            Who it is for
          </span>
          <h2 className="mt-4 text-3xl font-bold text-slate-900 md:text-4xl">Built for everyone who plans a room</h2>
        </div>

        {/* The tabs. Both are the same width, so the brass pill only has to
            slide by its own width to move from one to the other. */}
        <div className="audience-head mt-8 flex justify-center">
          <div
            role="tablist"
            className="relative grid grid-cols-2 rounded-full border border-white bg-white/80 p-1 shadow-lg shadow-slate-900/10 backdrop-blur"
          >
            <span
              className="audience-pill absolute top-1 bottom-1 left-1 rounded-full bg-brand-500 shadow-md shadow-brand-500/30"
              style={{
                width: 'calc(50% - 4px)',
                transform: `translateX(${active * 100}%)`,
              }}
              aria-hidden="true"
            >
              <span ref={bar} className="audience-progress" />
            </span>
            {audiences.map((item, i) => (
              <button
                key={item.tab}
                type="button"
                role="tab"
                aria-selected={i === active}
                onClick={() => setActive(i)}
                className={
                  'relative z-10 rounded-full px-6 py-2 text-sm font-semibold whitespace-nowrap transition-colors duration-300 ' +
                  (i === active ? 'text-ink' : 'text-slate-500 hover:text-slate-900')
                }
              >
                <span className="hidden sm:inline">{item.tab}</span>
                <span className="sm:hidden">{item.short}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-14 grid items-center gap-12 lg:grid-cols-2">
          {/* the outer box slides in once; key on the inner one gives new
              text for a new tab, so its lines rise in again */}
          <div className="audience-text">
            <div key={active}>
              <h3 className="audience-rise text-2xl font-bold text-slate-900 md:text-3xl" style={delay(0)}>
                {audience.title}
              </h3>
              <p className="audience-rise mt-4 text-base leading-relaxed text-slate-600" style={delay(1)}>
                {audience.text}
              </p>

              <ul className="mt-7 space-y-4">
                {audience.points.map((point, i) => (
                  <li
                    key={point}
                    className="audience-rise flex items-start gap-3 text-[15px] text-slate-700"
                    style={delay(2 + i)}
                  >
                    <span
                      className="audience-tick flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-500/15 text-green-600"
                      style={delay(3 + i)}
                    >
                      <Icon name="check" className="h-3.5 w-3.5" />
                    </span>
                    <span className="pt-0.5">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="audience-window">
            <EditorPreview scene={audience.scene} onTime={onTime} />
          </div>
        </div>
      </div>
    </section>
  )
}

export default Audience
