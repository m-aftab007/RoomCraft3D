// The landing page: every section stacked in the order it appears on screen.
// Each section is its own component, so this file reads like a table of contents.
//
// It opens with a 3D room that builds itself while the page is scrolled. A
// device that cannot draw it, and people who asked for less motion or less
// data, get the same story in pictures.

import { useCallback, useState } from 'react'
import { useLocation } from 'react-router'
import Navbar from '../components/landing/Navbar.jsx'
import RoomStory from '../components/landing/RoomStory.jsx'
import SayIt from '../components/landing/SayIt.jsx'
import Features from '../components/landing/Features.jsx'
import Audience from '../components/landing/Audience.jsx'
import CallToAction from '../components/landing/CallToAction.jsx'
import Footer from '../components/landing/Footer.jsx'
import BackToTop from '../components/landing/BackToTop.jsx'
import SmoothCursor from '../components/effects/SmoothCursor.jsx'
import AuthModal from '../components/auth/AuthModal.jsx'

// the popup for each address that has one
const popups = { '/login': 'login', '/signup': 'signup' }

const canShow3D = () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return false
  const test = document.createElement('canvas').getContext('webgl2')
  test?.getExtension('WEBGL_lose_context')?.loseContext() // it was only a question
  return Boolean(test)
}

const LandingPage = () => {
  const tab = popups[useLocation().pathname]
  const [live, setLive] = useState(canShow3D)
  const giveUp = useCallback((error) => {
    console.warn('The 3D room could not be shown', error)
    setLive(false)
  }, [])

  return (
    // id="top" is the target of the logo and the "Home" link
    <div id="top">
      <Navbar />
      <main>
        <RoomStory still={!live} onFail={giveUp} />
        <SayIt still={!live} />
        <Features />
        <Audience />
        <CallToAction />
      </main>
      <Footer />
      <BackToTop />
      {/* log in / sign up, over the page */}
      {tab && <AuthModal tab={tab} />}
      {/* the gliding mouse pointer (also on My Projects) */}
      <SmoothCursor />
    </div>
  )
}

export default LandingPage
