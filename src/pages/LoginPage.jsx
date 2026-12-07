// Log in and sign up, on one page with two cards side by side: Login on
// the left, Sign up on the right. Both are always visible.
//
// After logging in the user goes on to the page they first asked for (a
// share link, for example), or else to My Projects. Someone who is already
// logged in never sees this page.

import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import supabase from '../lib/supabase.jsx'
import { logIn, signUp } from '../lib/auth.jsx'
import useAuthStore from '../store/useAuthStore.jsx'

const label = 'block text-sm text-slate-300'
const input =
  'mt-1.5 w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none placeholder:text-slate-600 focus:border-blue-500 disabled:opacity-50'
const submit =
  'mt-6 w-full rounded bg-blue-500 py-2.5 text-sm font-semibold text-white hover:bg-blue-400 disabled:opacity-50'

const LoginPage = () => {
  const location = useLocation()
  const user = useAuthStore((state) => state.user)
  const ready = useAuthStore((state) => state.ready)

  // Both forms are on screen at once, so each one says which it is through
  // the hidden "mode" field. busy, error and message are shared: this state
  // only lives here while the page is open, never the logged-in user.
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const goTo = location.state?.from || '/projects'
  if (ready && user) return <Navigate to={goTo} replace />

  // The fields are read once, when the form is sent, the same way the
  // name popup on My Projects works.
  const handleSubmit = async (e) => {
    e.preventDefault()
    const form = new FormData(e.target)
    const mode = form.get('mode')
    const email = form.get('email').trim()
    const password = form.get('password')

    setBusy(mode)
    setError('')
    setMessage('')

    // On success there is nothing to do here: Supabase tells useAuthStore
    // about the new user, this page renders again, and the check above
    // sends the user on.
    if (mode === 'login') {
      const failed = await logIn(email, password)
      if (failed) setError(failed)
    } else {
      const result = await signUp(email, password)
      if (result.error) setError(result.error)
      else if (result.needsConfirm) {
        setMessage('Account created. Open the link in the email we sent you, then log in.')
      }
    }

    setBusy('')
  }

  // The same little toggle sits at the top of each card. Clicking it scrolls
  // to the other card, since both are on the page already.
  const Tabs = ({ active }) => (
    <div className="mb-6 flex rounded border border-slate-700 bg-slate-950 p-1 text-sm">
      {[
        { id: 'login', label: 'Log in' },
        { id: 'signup', label: 'Sign up' },
      ].map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() =>
            document.getElementById('card-' + item.id)?.scrollIntoView({ behavior: 'smooth' })
          }
          className={
            'flex-1 rounded-sm py-1.5 ' +
            (active === item.id ? 'bg-blue-500 text-white' : 'text-slate-400 hover:text-white')
          }
        >
          {item.label}
        </button>
      ))}
    </div>
  )

  return (
    <div className="blueprint-grid flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 py-12">
      <Link to="/" className="mb-10 block text-2xl font-bold text-white">
        RoomCraft3D
      </Link>

      {/* without the two keys in .env.local there is nothing to log in to */}
      {!supabase && (
        <p className="mb-6 w-full max-w-2xl rounded border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
          The cloud is not connected yet. Copy <code>.env.example</code> to{' '}
          <code>.env.local</code>, fill in your Supabase URL and key, and start{' '}
          <code>npm run dev</code> again.
        </p>
      )}

      <div className="grid w-full max-w-2xl grid-cols-2 gap-6">
        {/* Left card: Log in */}
        <div
          id="card-login"
          className="rounded-lg border border-slate-800 bg-slate-900 p-8 shadow-xl"
        >
          <Tabs active="login" />

          <form onSubmit={handleSubmit}>
            <input type="hidden" name="mode" value="login" />

            <label className={label}>
              Email
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                disabled={!supabase}
                placeholder="Enter your email address"
                className={input}
              />
            </label>

            <label className={`${label} mt-4`}>
              Password
              {/* Supabase asks for at least 6 characters, minLength checks it before sending */}
              <input
                name="password"
                type="password"
                required
                minLength={6}
                autoComplete="current-password"
                disabled={!supabase}
                placeholder="Enter your password"
                className={input}
              />
            </label>

            {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
            {message && <p className="mt-4 text-sm text-emerald-400">{message}</p>}

            <button type="submit" disabled={busy === 'login' || !supabase} className={submit}>
              {busy === 'login' ? 'Please wait...' : 'Log in'}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3 text-xs text-slate-500">
            <span className="h-px flex-1 bg-slate-800" />
            OR
            <span className="h-px flex-1 bg-slate-800" />
          </div>
        </div>

        {/* Right card: Sign up */}
        <div
          id="card-signup"
          className="rounded-lg border border-slate-800 bg-slate-900 p-8 shadow-xl"
        >
          <Tabs active="signup" />

          <form onSubmit={handleSubmit}>
            <input type="hidden" name="mode" value="signup" />

            <label className={label}>
              Email
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                disabled={!supabase}
                placeholder="Enter your email address"
                className={input}
              />
            </label>

            <label className={`${label} mt-4`}>
              Password
              <input
                name="password"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                disabled={!supabase}
                placeholder="Enter your password"
                className={input}
              />
            </label>

            {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
            {message && <p className="mt-4 text-sm text-emerald-400">{message}</p>}

            <button type="submit" disabled={busy === 'signup' || !supabase} className={submit}>
              {busy === 'signup' ? 'Please wait...' : 'Create an account'}
            </button>

            <label className="mt-4 flex items-start gap-2 text-sm text-slate-300">
              <input type="checkbox" className="mt-1" />
              Please keep me updated by email with the latest news, research
              findings, reward programs and event updates.
            </label>

            <button
              type="button"
              className="mt-4 w-full rounded border border-slate-700 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              Continue with Google
            </button>
          </form>
        </div>
      </div>

      <Link to="/" className="mt-6 block text-center text-sm text-slate-500 hover:text-white">
        Back to home
      </Link>
    </div>
  )
}

export default LoginPage
