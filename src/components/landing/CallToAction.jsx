// The closing call to action, the last thing before the footer: a deep green band
// that asks the visitor to start, with the same button as the hero.
// Behind it a faint isometric grid drifts, and a small room (MiniRoom.jsx)
// builds itself and floats, a nod to the room drawing in the hero.
// The text and the room come in once, when the band scrolls into view.

import GlowButton from '../ui/GlowButton.jsx'
import MiniRoom from './MiniRoom.jsx'
import useSeen from './useSeen.jsx'
import './CallToAction.css'

const CallToAction = () => {
  const [ref, seen] = useSeen(0.35)

  return (
    <section ref={ref} className={'cta relative overflow-hidden text-white' + (seen ? ' is-visible' : '')}>
      <div className="cta-grid" aria-hidden="true" />

      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 py-20 md:grid-cols-[1.2fr_1fr]">
        <div className="text-center md:text-left">
          <p className="cta-rise text-sm font-semibold tracking-widest text-brand-300 uppercase" style={{ '--delay': '0s' }}>
            Your next room starts here
          </p>
          <h2 className="cta-rise mt-3 text-3xl font-bold md:text-5xl" style={{ '--delay': '0.1s' }}>
            Ready to design your room?
          </h2>
          <p className="cta-rise mx-auto mt-4 max-w-md text-slate-200 md:mx-0" style={{ '--delay': '0.2s' }}>
            Sketch the walls, drop in furniture and look around it in 3D. Free to start, right in your browser.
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

        {/* the room only on wider screens, on phones the text is enough */}
        <div className="cta-room-wrap hidden md:block">
          <MiniRoom />
        </div>
      </div>
    </section>
  )
}

export default CallToAction
