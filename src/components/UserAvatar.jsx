// A round picture for the logged-in user, shown in the My Projects header
// instead of the full email address (UserCard shows the email when the
// avatar is pointed at or clicked). Screen readers still hear the email.
//
// The picture is a Lottie animation (a small vector animation saved as
// JSON) from LottieFiles, played with lottie-web. The file lives in
// public/animations/avatar.json. Until it is there, or if it cannot be
// loaded, the circle shows the first letter of the email instead.
//
// lottie-web is imported only when the avatar is shown, so the landing page
// does not download it. The "light" build only plays animations drawn as
// SVG, which is all we need, and is about half the size of the full one.

import { useEffect, useRef, useState } from 'react'

const ANIMATION = '/animations/avatar.json'

// The animation is drawn on a wide 800 × 600 canvas with the person in the
// middle, so shown whole it would be tiny inside the round avatar. This is
// the square around the animation's own round background (x, y, width,
// height, measured from avatar.json), so only that circle is shown and it
// fills the avatar. A different animation file needs its own numbers here.
const VISIBLE_AREA = '197 124.5 406 406'

// className sets the size, so the same avatar works small and large
const UserAvatar = ({ email = '', className = 'h-9 w-9' }) => {
  const boxRef = useRef(null)
  // true once the animation is playing, so the letter can be hidden
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    let animation = null
    // stops a slow download from starting after the header has gone
    let cancelled = false

    const start = async () => {
      const response = await fetch(ANIMATION)
      // Vite answers a missing file with the app's index.html, so the type
      // is checked too, not only the status
      if (!response.ok || !response.headers.get('content-type')?.includes('json')) return
      const animationData = await response.json()
      const { default: lottie } = await import('lottie-web/build/player/lottie_light')
      if (cancelled) return

      animation = lottie.loadAnimation({
        container: boxRef.current,
        renderer: 'svg',
        loop: true,
        autoplay: true,
        animationData,
        // viewBoxSize becomes the SVG's viewBox: the part of the drawing shown
        rendererSettings: { viewBoxSize: VISIBLE_AREA },
      })
      setPlaying(true)
    }
    // no animation file is not an error worth showing, the letter stays
    start().catch(() => {})

    return () => {
      cancelled = true
      animation?.destroy()
    }
  }, [])

  return (
    <span
      className={
        'relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-700 bg-slate-800 ' +
        className
      }
    >
      <span className="sr-only">Logged in as {email}</span>
      {!playing && (
        <span aria-hidden="true" className="text-sm font-semibold text-slate-200 uppercase">
          {email.charAt(0)}
        </span>
      )}
      {/* lottie-web draws its SVG inside this box */}
      <span ref={boxRef} aria-hidden="true" className="absolute inset-0" />
    </span>
  )
}

export default UserAvatar
