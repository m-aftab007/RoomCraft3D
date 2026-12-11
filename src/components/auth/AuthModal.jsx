// The log in / sign up popup, shown over the landing page.
//
// It belongs to the addresses, not to a button: /login opens it on the
// Log in tab and /signup on the Sign up tab (LandingPage.jsx shows it for
// those two), so refreshing, the back button and the links in emails all
// work. Closing it goes back to /.
//
// Inside, it shows one of four views:
//   login / signup   the two tabs (LogInForm.jsx, SignUpForm.jsx)
//   forgot           "Forgot password?" (ResetForms.jsx)
//   reset            the new password form, when the reset email's link
//                    brings the user to /login?reset=1
//
// The open, close, tab and shake animations are in AuthModal.css; the
// dialog behaviour (focus, Esc, scroll lock) is in useDialog.jsx.

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import supabase from '../../lib/supabase.jsx'
import useAuthStore from '../../store/useAuthStore.jsx'
import BrandLogo from '../BrandLogo.jsx'
import Icon from '../Icon.jsx'
import LogInForm from './LogInForm.jsx'
import SignUpForm from './SignUpForm.jsx'
import { ForgotForm, NewPassword } from './ResetForms.jsx'
import useDialog from './useDialog.jsx'
import './AuthModal.css'

const HEADINGS = {
  login: ['Welcome back', 'Log in to pick up your rooms where you left them.'],
  signup: ['Create your account', 'Free to start. Your rooms are saved to the cloud.'],
  forgot: ['Reset your password', "We'll email you a link to set a new one."],
  reset: ['Set a new password', 'Choose a new password for your account.'],
}

const CLOSE_TIME = 250 // ms, the length of the closing animation
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const AuthModal = ({ tab }) => {
  const navigate = useNavigate()
  const location = useLocation()
  const user = useAuthStore((state) => state.user)
  const ready = useAuthStore((state) => state.ready)

  const reset = new URLSearchParams(location.search).get('reset') === '1'
  const [forgot, setForgot] = useState(false)
  const [email, setEmail] = useState('') // shared by the tabs
  const [notice, setNotice] = useState('')
  const [closing, setClosing] = useState(false)
  // true while a form is logging in, so the redirect below waits for it
  const working = useRef(false)

  const cardRef = useRef(null)
  const bodyRef = useRef(null)
  const innerRef = useRef(null)

  const view = reset ? 'reset' : tab === 'login' && forgot ? 'forgot' : tab
  const [title, subtitle] = HEADINGS[view]
  // where to go after logging in: the page that sent the user here, if any
  const goTo = location.state?.from || '/projects'

  // plays the closing animation, then changes the address
  const close = (to = '/') => {
    if (closing) return
    setClosing(true)
    setTimeout(() => navigate(to, { replace: true }), calm() ? 0 : CLOSE_TIME)
  }

  useDialog(cardRef, () => close())

  // already logged in (a refresh on /login, say): go straight on
  useEffect(() => {
    if (ready && user && !reset && !working.current) navigate(goTo, { replace: true })
  }, [ready, user, reset, goTo, navigate])

  // the first field gets the focus, on opening and on every view change
  useEffect(() => {
    const timer = setTimeout(() => cardRef.current?.querySelector('input:not([disabled])')?.focus(), 60)
    return () => clearTimeout(timer)
  }, [view])

  // The card's height follows the form inside, so switching to the taller
  // Sign up tab grows the card smoothly (the CSS transition on .auth-body).
  useLayoutEffect(() => {
    const follow = () => (bodyRef.current.style.height = innerRef.current.offsetHeight + 'px')
    follow()
    const watcher = new ResizeObserver(follow)
    watcher.observe(innerRef.current)
    return () => watcher.disconnect()
  }, [])

  const goTab = (next, note = '') => {
    setForgot(false)
    setNotice(note)
    // replace: switching tabs should not fill the back button's history
    navigate('/' + next, { replace: true, state: location.state })
  }

  // a short shake of the card when something is wrong
  const fail = () => {
    working.current = false
    if (calm()) return
    cardRef.current.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-9px)' },
        { transform: 'translateX(8px)' },
        { transform: 'translateX(-5px)' },
        { transform: 'translateX(3px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 420, easing: 'ease-in-out' },
    )
  }

  // what every form gets (see LogInForm.jsx)
  const shared = {
    email,
    onEmail: (name, value) => name === 'email' && setEmail(value),
    begin: () => (working.current = true),
    // let the green tick show for a moment, then close and go on
    done: () => setTimeout(() => close(reset ? '/projects' : goTo), 700),
    fail,
    goTab,
  }

  const forms = {
    login: <LogInForm {...shared} notice={notice} onForgot={() => setForgot(true)} />,
    signup: (
      <SignUpForm
        {...shared}
        confirmLater={() => goTab('login', 'Account created. Open the link in the email we sent you, then log in.')}
      />
    ),
    forgot: <ForgotForm {...shared} onBack={() => setForgot(false)} />,
    reset: (
      <NewPassword
        {...shared}
        linkWorked={!ready || Boolean(user)}
        onForgot={() => navigate('/login', { replace: true })}
      />
    ),
  }

  return (
    <div
      className={'auth-backdrop' + (closing ? ' is-closing' : '')}
      // mousedown, not click: a drag that starts in the card and ends
      // outside it should not close the popup
      onMouseDown={(event) => event.target === event.currentTarget && close()}
    >
      <div ref={cardRef} role="dialog" aria-modal="true" aria-labelledby="auth-title" className="auth-card">
        <div className="auth-grid" aria-hidden="true" />
        <span className="auth-handle" aria-hidden="true" />

        <button type="button" className="auth-close" onClick={() => close()} aria-label="Close">
          <Icon name="close" className="h-5 w-5" />
        </button>

        <div className="auth-scroll">
          <header className="auth-head">
            <BrandLogo variant="dark" className="h-9" />
            {/* keyed, so the heading fades in again when the view changes */}
            <div key={view} className="auth-heading">
              <h2 id="auth-title">{title}</h2>
              <p>{subtitle}</p>
            </div>
          </header>

          {!supabase && (
            <p className="auth-offline">
              The cloud is not connected yet. Copy <code>.env.example</code> to <code>.env.local</code>, fill in your
              Supabase URL and key, and start <code>npm run dev</code> again.
            </p>
          )}

          {/* the tabs stay at the top while the card scrolls */}
          {(view === 'login' || view === 'signup') && (
            <div className="auth-tabs-bar">
              <div className="auth-tabs" role="tablist" aria-label="Log in or sign up">
                <span className={'auth-pill' + (view === 'signup' ? ' is-right' : '')} aria-hidden="true" />
                <button type="button" role="tab" aria-selected={view === 'login'} onClick={() => goTab('login')}>
                  Log in
                </button>
                <button type="button" role="tab" aria-selected={view === 'signup'} onClick={() => goTab('signup')}>
                  Sign up
                </button>
              </div>
            </div>
          )}

          <div ref={bodyRef} className="auth-body">
            <div ref={innerRef} className="auth-inner">
              {/* keyed, so a new view fades in and its fields come in one by one */}
              <div key={view} className="auth-swap">
                {forms[view]}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AuthModal
