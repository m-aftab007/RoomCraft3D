// The landing page: every section stacked in the order it appears on screen.
// Each section is its own component, so this file reads like a table of contents.

import { useLocation } from 'react-router'
import Navbar from '../components/landing/Navbar.jsx'
import Hero from '../components/landing/Hero.jsx'
import HowItWorks from '../components/landing/HowItWorks.jsx'
import Features from '../components/landing/Features.jsx'
import Audience from '../components/landing/Audience.jsx'
import CallToAction from '../components/landing/CallToAction.jsx'
import Footer from '../components/landing/Footer.jsx'
import BackToTop from '../components/landing/BackToTop.jsx'
import SmoothCursor from '../components/effects/SmoothCursor.jsx'
import AuthModal from '../components/auth/AuthModal.jsx'

// the popup for each address that has one
const popups = { '/login': 'login', '/signup': 'signup' }

const LandingPage = () => {
  const tab = popups[useLocation().pathname]

  return (
    // id="top" is the target of the logo and the "Home" link
    <div id="top">
      <Navbar />
      <main>
        <Hero />
        <HowItWorks />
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
