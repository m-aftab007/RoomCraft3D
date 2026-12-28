// The closing call to action, the last thing before the footer: a deep green
// band that asks the visitor to start. The room of the 3D story stands here
// once more, finished. It is a picture (tools/makeLanding.jsx) that leans a
// little towards the mouse, and a brass light follows the mouse behind it.
// The text and the room come in once, when the band scrolls into view.

import { useState } from 'react'
import GlowCursor from '../effects/GlowCursor.jsx'
import GlowButton from '../ui/GlowButton.jsx'
import useSeen from './useSeen.jsx'
import './CallToAction.css'

const CallToAction = () => {
  const [ref, seen] = useSeen(0.35)
  const [hasMouse] = useState(() => window.matchMedia('(hover: hover)').matches)

  // set straight on the style, so following the mouse renders nothing again
  const look = (e) => {
    const box = ref.current.getBoundingClientRect()
    ref.current.style.setProperty('--x', ((e.clientX - box.left) / box.width - 0.5).toFixed(3))
    ref.current.style.setProperty('--y', ((e.clientY - box.top) / box.height - 0.5).toFixed(3))
  }

  return (
    <section
      ref={ref}
      onPointerMove={hasMouse ? look : undefined}
      className={'cta relative overflow-hidden text-white' + (seen ? ' is-visible' : '')}
    >
      <div className="cta-grid" aria-hidden="true" />
      {/* it needs a canvas of its own, so it waits until the band is seen */}
      {seen && hasMouse && (
        <GlowCursor color="#ebb14f" intensity={1.2} trailWidth={3} linger={1.4} glow={1.2} style={{ position: 'absolute', inset: 0 }} />
      )}

      <div className="relative mx-auto grid max-w-6xl items-center gap-x-6 px-6 md:grid-cols-[1.1fr_1fr]">
        <div className="pt-16 text-center md:py-24 md:text-left">
          <p className="cta-rise text-sm font-semibold tracking-widest text-brand-300 uppercase" style={{ '--delay': '0s' }}>
            Your next room starts here
          </p>
          <h2 className="cta-rise mt-3 text-3xl font-bold md:text-5xl" style={{ '--delay': '0.1s' }}>
            Ready to design your room?
          </h2>
          <p className="cta-rise mx-auto mt-4 max-w-md text-slate-200 md:mx-0" style={{ '--delay': '0.2s' }}>
            Draw the walls, or describe the room in your own words, and look around it in 3D. Free to start, right in your
            browser.
          </p>

          <div
            className="cta-rise mt-8 flex flex-wrap items-center justify-center gap-4 md:justify-start"
            style={{ '--delay': '0.3s' }}
          >
            <GlowButton to="/signup">Start Designing Free</GlowButton>
            <a href="#how-it-works" className="cta-link">
              See how it works
            </a>
          </div>
        </div>

        <div className="cta-room">
          <img src="/landing/story-style.webp" alt="" width="1500" height="1500" loading="lazy" />
        </div>
      </div>
    </section>
  )
}

export default CallToAction
