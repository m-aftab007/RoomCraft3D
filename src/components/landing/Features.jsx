// Grid of the six main features.
// Every card describes something the proposal commits to, so the page does
// not promise more than the project delivers. The pictures are rooms and
// furniture made with the app (tools/makeLanding.jsx), not stock photos.
//
// The cards come two at a time. The section stays pinned on the screen
// while the page scrolls through it, and the three pairs take turns in the
// same place: a pair flies in from the sides, tilted, and straightens as
// it lands (the idea is from systemheuristics.com). When the next pair
// flies in, the one before it fades away: it blurs, shrinks and drifts up.
// Everything follows the scrolling, so it goes back when the page is
// scrolled up. The pinning is the same as the step cards'
// (useStickyStep.jsx); the styles are in Features.css.

import FeatureCard from './FeatureCard.jsx'
import useStickyStep from './useStickyStep.jsx'
import './Features.css'

const features = [
  {
    icon: 'sync',
    title: 'Real-Time 2D/3D Sync',
    text: 'Draw a wall in the plan and it stands in 3D the same moment. Both views show one room, so they always agree.',
    picture: '/landing/feature-sync.webp',
  },
  {
    icon: 'grid',
    title: 'Furniture Library',
    text: 'More than 100 pieces, each in its real size: sofas, beds, wardrobes, dining sets, kitchens, bathrooms and lamps.',
    picture: '/landing/feature-library.webp',
  },
  {
    icon: 'drop',
    title: 'Material & Color Swap',
    text: 'Switch between velvet, leather, linen, wood grains and paint colors, on furniture, walls and floors.',
    picture: '/landing/feature-material.webp',
  },
  {
    icon: 'sun',
    title: 'Realistic Shadows',
    text: 'Sun and sky light the room while you move. Hold still for a second, and the shadows turn as soft as in a photo.',
    picture: '/landing/feature-light.webp',
  },
  {
    icon: 'share',
    title: 'Save & Share Instantly',
    text: 'Your rooms are kept in your account, and one link opens a complete design on any device.',
    picture: '/landing/feature-share.webp',
  },
  {
    icon: 'download',
    title: 'Export Your Floor Plan',
    text: 'Download the measured plan, a PNG photo of the room and a 3D model of it, all in one go.',
    picture: '/landing/feature-export.webp',
  },
]

// the six features as pairs
const pairs = [features.slice(0, 2), features.slice(2, 4), features.slice(4, 6)]

// how far away and how tilted a card starts, before it flies in
const START = { x: 70, y: 140, turn: 22 } // x in % of the card's width, y in px, turn in degrees

const clamp = (n) => Math.max(0, Math.min(1, n))

// How far each pair has flown in (0 to 1), from the section's `stage`
// (see useStickyStep). The first pair flies in while the section comes
// up the screen, the others while it is pinned; between them there is a
// stretch where a pair just stands, so it can be read.
const arrivals = (stage) => {
  const pinned = clamp(stage)
  return [clamp((stage + 0.7) / 0.7), clamp((pinned - 0.12) / 0.3), clamp((pinned - 0.55) / 0.3)]
}

// arrived: how far this pair has flown in; gone: how far it has faded away
const Pair = ({ pair, arrived, gone }) => {
  const away = (1 - arrived) ** 1.6 // 1 at the start, 0 when landed

  return (
    <div
      className="features-pair grid gap-8 sm:grid-cols-2"
      style={{
        opacity: 1 - gone,
        filter: gone > 0 ? `blur(${gone * 10}px)` : undefined,
        transform: gone > 0 ? `translateY(${-70 * gone}px) scale(${1 - 0.1 * gone})` : undefined,
        // a pair that is mostly gone cannot be hovered or clicked
        pointerEvents: gone > 0.5 || arrived < 0.5 ? 'none' : undefined,
      }}
    >
      {pair.map((feature, i) => {
        const side = i === 0 ? -1 : 1 // left card comes from the left
        // The flight is on a wrapper, because the card itself grows on
        // hover with its own transform.
        return (
          <div
            key={feature.title}
            className="features-flight"
            style={{
              transform: `translate(${side * START.x * away}%, ${START.y * away}px) rotate(${side * START.turn * away}deg)`,
              // unseen while waiting at the side, solid once landed
              opacity: 1 - away,
            }}
          >
            <FeatureCard {...feature} />
          </div>
        )
      })}
    </div>
  )
}

const Features = () => {
  const [track, pin, stage] = useStickyStep()
  const arrived = arrivals(stage)
  // which pair is in front, for the dots under the cards
  const current = arrived[2] > 0.5 ? 2 : arrived[1] > 0.5 ? 1 : 0

  return (
    // the id is what the "Features" link in the navbar scrolls to.
    // overflow-x-clip: the cards start outside the page's sides, and must
    // not make the page scroll sideways
    <section id="features" className="scroll-mt-14 overflow-x-clip bg-page">
      <div ref={track}>
        <div ref={pin} className="features-pin">
          <div className="mx-auto w-full max-w-6xl px-6">
            <h2 className="text-3xl font-bold text-slate-900">Everything you need to plan a room</h2>

            {/* all three pairs stand in the same place, one over the other */}
            <div className="features-stage mt-10">
              {pairs.map((pair, i) => (
                <Pair key={pair[0].title} pair={pair} arrived={arrived[i]} gone={arrived[i + 1] ?? 0} />
              ))}
            </div>

            {/* one dot per pair; the one in front is long and brass */}
            <div className="mt-10 flex justify-center gap-2" aria-hidden="true">
              {pairs.map((pair, i) => (
                <span
                  key={pair[0].title}
                  className={
                    'h-2 rounded-full transition-all duration-300 ' + (i === current ? 'w-8 bg-brand-500' : 'w-2 bg-slate-300')
                  }
                />
              ))}
            </div>
          </div>
        </div>
        {/* the scrolling the section stays pinned for */}
        <div className="features-pin-length" aria-hidden="true" />
      </div>
    </section>
  )
}

export default Features
