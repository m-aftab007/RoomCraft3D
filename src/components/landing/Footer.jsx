// Page footer: the brand with a short tagline and the project details, then
// two link groups, then a bottom bar with the copyright.
// It only links to things that exist, so there are no dead pages.
// Its id is the target of the navbar's "About" link.
//
// Behind it a faint grid lights up around the mouse (--mx / --my are set on
// mouse move), and the columns fade up one after another when it is seen.
// The looks are in Footer.css.

import { useRef } from 'react'
import { Link } from 'react-router'
import Logo from './Logo.jsx'
import useSeen from './useSeen.jsx'
import './Footer.css'

const GITHUB = 'https://github.com/m-aftab007/RoomCraft3D'

const explore = [
  { label: 'Home', href: '#top' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'AI Studio', href: '#studio' },
  { label: 'Features', href: '#features' },
  { label: "Who it's for", href: '#who-its-for' },
]

const project = [
  { label: 'Start designing', to: '/signup' },
  { label: 'Source code', href: GITHUB },
  { label: 'Report an issue', href: GITHUB + '/issues' },
]

// one footer link: an inside link (to) uses the router, the rest are <a>
const FooterLink = ({ label, href, to }) => {
  const outside = href?.startsWith('http')
  const inner = <span className="footer-link-text">{label}</span>

  return (
    <li>
      {to ? (
        <Link to={to} className="footer-link">
          {inner}
        </Link>
      ) : (
        <a
          href={href}
          className="footer-link"
          // outside links open in a new tab
          {...(outside && { target: '_blank', rel: 'noreferrer' })}
        >
          {inner}
        </a>
      )}
    </li>
  )
}

const GithubMark = () => (
  <svg viewBox="0 0 16 16" className="h-5 w-5" fill="currentColor" aria-hidden="true">
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
  </svg>
)

const Footer = () => {
  const [ref, seen] = useSeen(0.15)
  const glowRef = useRef(null)

  // move the grid light to the mouse; plain CSS variables, so no re-render
  const followMouse = (event) => {
    const box = event.currentTarget.getBoundingClientRect()
    glowRef.current.style.setProperty('--mx', event.clientX - box.left + 'px')
    glowRef.current.style.setProperty('--my', event.clientY - box.top + 'px')
  }

  return (
    <footer
      id="about"
      ref={ref}
      onMouseMove={followMouse}
      className={'site-footer relative overflow-hidden' + (seen ? ' is-visible' : '')}
    >
      <div className="footer-hairline" aria-hidden="true" />
      <div ref={glowRef} className="footer-backdrop" aria-hidden="true">
        <div className="footer-grid" />
        <div className="footer-grid footer-grid--lit" />
      </div>

      <div className="relative mx-auto max-w-6xl px-6 pt-16 pb-8">
        <div className="grid gap-12 md:grid-cols-[1.6fr_1fr_1fr]">
          <div className="footer-rise" style={{ '--delay': '0s' }}>
            <div className="footer-logo inline-block">
              <Logo />
            </div>
            <p className="mt-4 max-w-xs text-slate-400">Design rooms in 3D, right in your browser.</p>

            <div className="footer-about mt-6">
              <p className="text-xs font-semibold tracking-widest text-white uppercase">About the project</p>
              <p className="mt-2 text-sm text-slate-400">
                Final Year Project · Department of Computer Science · University of Mianwali
              </p>
            </div>

            <a href={GITHUB} target="_blank" rel="noreferrer" className="footer-social mt-6" aria-label="RoomCraft3D on GitHub">
              <GithubMark />
            </a>
          </div>

          <div className="footer-rise text-sm" style={{ '--delay': '0.12s' }}>
            <p className="font-semibold text-white">Explore</p>
            <ul className="mt-4 space-y-3">
              {explore.map((link) => (
                <FooterLink key={link.label} {...link} />
              ))}
            </ul>
          </div>

          <div className="footer-rise text-sm" style={{ '--delay': '0.24s' }}>
            <p className="font-semibold text-white">Project</p>
            <ul className="mt-4 space-y-3">
              {project.map((link) => (
                <FooterLink key={link.label} {...link} />
              ))}
            </ul>
          </div>
        </div>

        <div
          className="footer-rise mt-14 flex flex-col gap-3 border-t border-slate-800 pt-6 text-sm text-slate-400 md:flex-row md:items-center md:justify-between"
          style={{ '--delay': '0.36s' }}
        >
          <p>
            © 2026 RoomCraft3D. Made with <span className="footer-heart">♥</span> in Mianwali.
          </p>
          <p>Built with React, Three.js and Supabase.</p>
          <p>Precision-built for the web.</p>
        </div>
      </div>

      {/* the big faded name along the bottom edge */}
      <p className="footer-wordmark" aria-hidden="true">
        RoomCraft3D
      </p>
    </footer>
  )
}

export default Footer
