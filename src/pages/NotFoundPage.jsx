// The page for an address the app does not know, like /abc (App.jsx sends
// every unknown address here).
//
// The picture is a Lottie animation (a JSON file from LottieFiles) in
// public/animations/error-404.json, played with lottie-web like the avatar
// (UserAvatar.jsx). It is drawn for a light background, so it sits on a pale
// mist circle that works in both themes. People who ask for less motion get
// its first frame, standing still.

import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import BrandLogo from '../components/BrandLogo.jsx'
import AnimatedThemeToggler from '../components/AnimatedThemeToggler.jsx'

const ANIMATION = '/animations/error-404.json'

const NotFoundPage = () => {
  const boxRef = useRef(null)

  useEffect(() => {
    let animation = null
    // stops a slow download from starting after the page has gone
    let cancelled = false

    const start = async () => {
      const response = await fetch(ANIMATION)
      // Vite answers a missing file with the app's index.html, so the type
      // is checked too, not only the status
      if (!response.ok || !response.headers.get('content-type')?.includes('json')) return
      const animationData = await response.json()
      const { default: lottie } = await import('lottie-web/build/player/lottie_light')
      if (cancelled) return

      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      animation = lottie.loadAnimation({
        container: boxRef.current,
        renderer: 'svg',
        loop: true,
        autoplay: !calm,
        animationData,
      })
      if (calm) animation.goToAndStop(0, true)
    }
    // without the animation the circle simply stays empty
    start().catch(() => {})

    return () => {
      cancelled = true
      animation?.destroy()
    }
  }, [])

  return (
    <div className="themed app-backdrop flex min-h-screen flex-col text-white">
      <header className="flex h-14 items-center justify-between px-6">
        <Link to="/" className="flex items-center">
          <BrandLogo className="h-10" />
        </Link>
        <AnimatedThemeToggler />
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
        {/* lottie-web draws its SVG inside this box; aria-hidden because it
            is decoration, the heading says what happened */}
        <div
          ref={boxRef}
          aria-hidden="true"
          className="h-64 w-64 overflow-hidden rounded-full bg-[#e8eef7] shadow-[0_20px_60px_-20px_rgb(37_99_235/0.45)] ring-1 ring-slate-700 sm:h-80 sm:w-80"
        />

        <p className="mt-8 text-sm font-semibold tracking-widest text-blue-400">ERROR 404</p>
        <h1 className="mt-2 text-3xl font-bold md:text-4xl">This page doesn't exist</h1>
        <p className="mt-3 max-w-md text-slate-400">
          The address may be mistyped, or the page has moved. Your projects are safe.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="rounded-lg bg-linear-to-r from-blue-600 to-indigo-600 px-5 py-2.5 font-semibold text-[#fff]"
          >
            Go to home
          </Link>
          <Link to="/projects" className="rounded-lg border border-slate-700 px-5 py-2.5 font-semibold text-slate-200">
            My projects
          </Link>
        </div>
      </main>
    </div>
  )
}

export default NotFoundPage
