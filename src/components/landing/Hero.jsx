// First section of the landing page: the headline, the two main buttons
// and the room animation. "Watch Demo" opens the demo video popup.

import { useState } from 'react'
import Icon from '../Icon.jsx'
import GlowCursor from '../effects/GlowCursor.jsx'
import GlowButton from '../ui/GlowButton.jsx'
import FillButton from '../ui/FillButton.jsx'
import RoomDrawing from './RoomDrawing.jsx'
import DemoVideo from './DemoVideo.jsx'

const Hero = () => {
  const [demoOpen, setDemoOpen] = useState(false)

  return (
    <section className="bg-slate-950 text-white">
      {/* the glow only covers the headline area, not the strip at the bottom.
          Its colour matches the blue-500 used for the buttons and headline. */}
      <GlowCursor color="#5f8bff" intensity={1.3} trailWidth={3} linger={1.4} glow={1.2} clickBurst theme="dark">
        {/* Two columns from tablet size up: the text on the left, the room
            animation on the right. On phones the animation goes under the
            text, and the text is centred. */}
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 md:grid-cols-2">
          <div className="text-center md:text-left">
            <h1 className="text-4xl leading-tight font-bold md:text-5xl">
              {/* nowrap keeps "in 3D." together when the headline wraps */}
              Design your room <span className="whitespace-nowrap">in 3D.</span>
              <span className="block text-blue-500">Right in your browser.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-md text-slate-400 md:mx-0">
              Draw your floor plan, drag in furniture, and switch between 2D and 3D instantly. Built for precise spatial
              planning.
            </p>

            {/* items-center keeps the two buttons lined up, they differ in height */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <GlowButton to="/signup">Start Designing Free</GlowButton>
              <FillButton onClick={() => setDemoOpen(true)}>
                <Icon name="play" className="h-4 w-4" />
                Watch Demo
              </FillButton>
            </div>
          </div>

          <RoomDrawing />
        </div>
      </GlowCursor>

      <p className="border-t border-slate-800 py-6 text-center text-sm text-slate-500">
        Built for Pakistan's furniture retail industry
      </p>
      <DemoVideo open={demoOpen} onClose={() => setDemoOpen(false)} />
    </section>
  )
}

export default Hero
