// The "Log in" tab of the popup: email, password, "Forgot password?" and
// the Log in button.
//
// The popup (AuthModal.jsx) hands in what every form shares:
//   email / onEmail   the email, kept when switching tabs
//   notice            good news to show on top (e.g. after signing up)
//   begin / done      called before the request and after it worked
//   fail              called when it did not: the card shakes
//   goTab / onForgot  the links at the bottom

import { useState } from 'react'
import { logIn } from '../../lib/auth.jsx'
import supabase from '../../lib/supabase.jsx'
import AuthField from './AuthField.jsx'
import AuthButton from './AuthButton.jsx'
import AuthNote from './AuthNote.jsx'
import useAuthForm from './useAuthForm.jsx'
import { checkEmail, checkPassword, friendly } from './authRules.jsx'

const LogInForm = ({ email, onEmail, notice, begin, done, fail, goTab, onForgot }) => {
  const form = useAuthForm({ email, password: '' }, { email: checkEmail, password: checkPassword }, onEmail)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  const send = async (event) => {
    event.preventDefault()
    setError('')
    if (!form.check()) return fail()

    setStatus('busy')
    begin()
    const failed = await logIn(form.values.email.trim(), form.values.password)
    if (failed) {
      setStatus('idle')
      setError(friendly(failed))
      return fail()
    }
    setStatus('done')
    done()
  }

  return (
    <form onSubmit={send} noValidate className="auth-stagger space-y-4">
      {notice && <AuthNote type="ok">{notice}</AuthNote>}

      <AuthField
        label="Email"
        icon="mail"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        disabled={!supabase}
        {...form.field('email')}
      />

      <AuthField
        label="Password"
        icon="lock"
        type="password"
        autoComplete="current-password"
        placeholder="Your password"
        disabled={!supabase}
        {...form.field('password')}
      >
        <button type="button" className="auth-link auth-forgot" onClick={onForgot}>
          Forgot password?
        </button>
      </AuthField>

      {error && <AuthNote>{error}</AuthNote>}

      <AuthButton status={status} busyText="Logging in">
        Log in
      </AuthButton>

      <p className="auth-switch">
        Not a member?{' '}
        <button type="button" className="auth-link" onClick={() => goTab('signup')}>
          Sign up now
        </button>
      </p>
    </form>
  )
}

export default LogInForm
