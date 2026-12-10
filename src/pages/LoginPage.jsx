// Log in and sign up in a single card with animated sliding tabs.
// Left tab = Log in, Right tab = Sign up. Dark theme preserved.
// All Supabase auth functionality unchanged.

import { useState, useRef, useEffect } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import supabase from '../lib/supabase.jsx'
import { logIn, signUp } from '../lib/auth.jsx'
import useAuthStore from '../store/useAuthStore.jsx'
import BrandLogo from '../components/BrandLogo.jsx'
import SlideButton from '../components/ui/SlideButton.jsx'

const label = 'block text-sm text-slate-300'
const input =
  'mt-1.5 w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none placeholder:text-slate-600 focus:border-blue-500 disabled:opacity-50 transition-colors'
const submit =
  'relative z-10 w-full rounded bg-blue-500 py-2.5 text-sm font-semibold text-white hover:bg-blue-400 disabled:opacity-50 transition-colors'
const tabBtn =
  'relative z-10 flex-1 py-2.5 text-sm font-medium transition-colors rounded-lg'

const LoginPage = () => {
  const location = useLocation()
  const user = useAuthStore((state) => state.user)
  const ready = useAuthStore((state) => state.ready)

  const [mode, setMode] = useState('login') // 'login' | 'signup'
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const sliderRef = useRef(null)

  // Animate slider tab position.
  // React needs every hook (useState, useEffect...) to run on every render,
  // in the same order, so this effect has to come before the early return
  // below. Placed after it, logging in made the page skip it and React
  // stopped with an error instead of opening My Projects.
  useEffect(() => {
    if (sliderRef.current) {
      sliderRef.current.style.transform = mode === 'signup' ? 'translateX(100%)' : 'translateX(0)'
    }
  }, [mode])

  // already logged in (or just logged in): go on to where the user was headed
  const goTo = location.state?.from || '/projects'
  if (ready && user) return <Navigate to={goTo} replace />

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (error) setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')

    const email = formData.email.trim()
    const password = formData.password

    if (mode === 'login') {
      const failed = await logIn(email, password)
      if (failed) setError(failed)
    } else {
      if (password !== formData.confirmPassword) {
        setError('Passwords do not match')
        setBusy(false)
        return
      }
      const result = await signUp(email, password, formData.name.trim())
      if (result.error) setError(result.error)
      else if (result.needsConfirm) {
        setMessage('Account created. Open the link in the email we sent you, then log in.')
        setMode('login')
        setFormData({ name: '', email: '', password: '', confirmPassword: '' })
      }
    }

    setBusy(false)
  }

  const switchMode = (newMode) => {
    if (!busy) {
      setMode(newMode)
      setError('')
      setMessage('')
      setFormData({ name: '', email: '', password: '', confirmPassword: '' })
    }
  }

  return (
    <div className="blueprint-grid flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 py-12">
      {/* the login page is dark in both themes */}
      <Link to="/" className="mb-10 block">
        <BrandLogo variant="dark" className="h-12" />
      </Link>

      {/* Cloud not connected warning */}
      {!supabase && (
        <p className="mb-6 w-full max-w-md rounded border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200 text-center">
          The cloud is not connected yet. Copy <code>.env.example</code> to{' '}
          <code>.env.local</code>, fill in your Supabase URL and key, and start{' '}
          <code>npm run dev</code> again.
        </p>
      )}

      <div className="w-full max-w-md">
        {/* Single card with sliding tabs */}
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
          {/* Tab header with animated slider */}
          <div className="relative flex h-12 w-full items-center rounded-lg border border-slate-700 bg-slate-800 p-1">
            {/* Animated slider background */}
            <div
              ref={sliderRef}
              className="absolute left-0 top-0 h-full w-1/2 rounded-md bg-gradient-to-r from-blue-600 to-blue-500 transition-transform duration-500 ease-[cubic-bezier(0.68,-0.55,0.265,1.55)]"
              aria-hidden="true"
            />
            {/* Login tab */}
            <button
              type="button"
              onClick={() => switchMode('login')}
              disabled={busy}
              className={tabBtn + (mode === 'login' ? ' text-white' : ' text-slate-400 hover:text-white')}
            >
              Log in
            </button>
            {/* Signup tab */}
            <button
              type="button"
              onClick={() => switchMode('signup')}
              disabled={busy}
              className={tabBtn + (mode === 'signup' ? ' text-white' : ' text-slate-400 hover:text-white')}
            >
              Sign up
            </button>
          </div>

          {/* Form container */}
          <div className="mt-6">
            {/* Login Form */}
            {mode === 'login' && (
              <form onSubmit={handleSubmit} className="space-y-5 animate-slide-in">
                <label className={label}>
                  Email
                  <input
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    autoComplete="email"
                    disabled={!supabase || busy}
                    placeholder="Enter your email address"
                    className={input}
                  />
                </label>

                <label className={label}>
                  Password
                  <input
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    minLength={6}
                    autoComplete="current-password"
                    disabled={!supabase || busy}
                    placeholder="Enter your password"
                    className={input}
                  />
                </label>

                <div className="text-right">
                  <a href="#" className="text-xs text-blue-400 hover:underline">
                    Forgot password?
                  </a>
                </div>

                {error && <p className="text-sm text-red-400 animate-shake">{error}</p>}
                {message && <p className="text-sm text-emerald-400">{message}</p>}

                <SlideButton type="submit" icon="logIn" wide disabled={busy || !supabase}>
                  {busy ? 'Please wait...' : 'Log in'}
                </SlideButton>

                <p className="text-center text-sm text-slate-400">
                  Not a member?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    disabled={busy}
                    className="text-blue-400 hover:underline font-medium"
                  >
                    Sign up now
                  </button>
                </p>
              </form>
            )}

            {/* Signup Form */}
            {mode === 'signup' && (
              <form onSubmit={handleSubmit} className="space-y-5 animate-slide-in">
                {/* shown next to the avatar in the app, see lib/userName */}
                <label className={label}>
                  Full Name
                  <input
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    autoComplete="name"
                    disabled={!supabase || busy}
                    placeholder="Enter your name"
                    className={input}
                  />
                </label>

                <label className={label}>
                  Email
                  <input
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    autoComplete="email"
                    disabled={!supabase || busy}
                    placeholder="Enter your email address"
                    className={input}
                  />
                </label>

                <label className={label}>
                  Password
                  <input
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    disabled={!supabase || busy}
                    placeholder="Create a password"
                    className={input}
                  />
                </label>

                <label className={label}>
                  Confirm Password
                  <input
                    name="confirmPassword"
                    type="password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    disabled={!supabase || busy}
                    placeholder="Confirm your password"
                    className={input}
                  />
                </label>

                {error && <p className="text-sm text-red-400 animate-shake">{error}</p>}
                {message && <p className="text-sm text-emerald-400">{message}</p>}

                <button type="submit" disabled={busy || !supabase} className={submit}>
                  {busy ? 'Please wait...' : 'Create an account'}
                </button>

                <label className="flex items-start gap-2 text-sm text-slate-300">
                  <input type="checkbox" className="mt-1 accent-blue-500" />
                  Please keep me updated by email with the latest news, research
                  findings, reward programs and event updates.
                </label>

                <button
                  type="button"
                  disabled={busy || !supabase}
                  className="w-full rounded border border-slate-700 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
                >
                  Continue with Google
                </button>

                <p className="text-center text-sm text-slate-400">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    disabled={busy}
                    className="text-blue-400 hover:underline font-medium"
                  >
                    Log in
                  </button>
                </p>
              </form>
            )}
          </div>
        </div>

        <Link to="/" className="mt-6 block text-center text-sm text-slate-500 hover:text-white transition-colors">
          Back to home
        </Link>
      </div>

      {/* Keyframe animations for form switching */}
      <style jsx global>{`
        @keyframes slide-in {
          from { opacity: 0; transform: translateX(20px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }
        .animate-slide-in { animation: slide-in 0.4s cubic-bezier(0.68,-0.55,0.265,1.55); }
        .animate-shake { animation: shake 0.4s ease-in-out; }
      `}</style>
    </div>
  )
}

export default LoginPage