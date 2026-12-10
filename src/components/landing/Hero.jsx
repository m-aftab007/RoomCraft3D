// First section of the landing page: the headline and the two main buttons.

import { Link } from 'react-router'
import Icon from '../Icon.jsx'
import GlowCursor from '../effects/GlowCursor.jsx'

const Hero = () => {
  return (
    <section className="bg-slate-950 text-white">
      {/* the glow only covers the headline area, not the strip at the bottom.
          Its colour matches the blue-500 used for the buttons and headline. */}
      <GlowCursor
        color="#5f8bff"
        intensity={1.3}
        trailWidth={3}
        linger={1.4}
        glow={1.2}
        clickBurst
        theme="dark"
      >
        {/* the text is centred, mx-auto keeps the paragraph under the headline */}
        <div className="mx-auto max-w-6xl px-6 py-24 text-center">
          <div>
            <h1 className="text-4xl leading-tight font-bold md:text-5xl">
              Design your room in 3D.
              <span className="block text-blue-500">Right in your browser.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-md text-slate-400">
              Draw your floor plan, drag in furniture, and switch between 2D and 3D instantly.
              Built for precise spatial planning.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to="/login"
                className="rounded bg-blue-500 px-5 py-2.5 text-sm font-semibold hover:bg-blue-400"
              >
                Start Designing Free
              </Link>
              <a
                href="#"
                className="flex items-center gap-2 rounded border border-slate-700 px-5 py-2.5 text-sm font-semibold hover:border-slate-500"
              >
                <Icon name="play" className="h-4 w-4" />
                Watch Demo
              </a>
            </div>
          </div>
        </div>
      </GlowCursor>

      <p className="border-t border-slate-800 py-6 text-center text-sm text-slate-500">
        Built for Pakistan's furniture retail industry
      </p>
    </section>
  )
}

export default Hero
