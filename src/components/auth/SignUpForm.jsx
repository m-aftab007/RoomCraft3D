// The "Sign up" tab of the popup: full name, email, password (with a
// strength bar) and "Create an account". Same props as LogInForm.jsx, plus
// confirmLater: called when Supabase wants the email confirmed before the
// first log in, so the popup can switch to Log in and say so.

import { useState } from 'react'
import { signUp } from '../../lib/auth.jsx'
import supabase from '../../lib/supabase.jsx'
import AuthField from './AuthField.jsx'
import AuthButton from './AuthButton.jsx'
import AuthNote from './AuthNote.jsx'
import useAuthForm from './useAuthForm.jsx'
import { checkEmail, checkName, checkPassword, friendly, passwordStrength } from './authRules.jsx'

const STRENGTH = ['', 'Weak', 'Good', 'Strong']

const SignUpForm = ({ email, onEmail, begin, done, fail, goTab, confirmLater }) => {
  const form = useAuthForm(
    { name: '', email, password: '' },
    { name: checkName, email: checkEmail, password: checkPassword },
    onEmail,
  )
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const strength = passwordStrength(form.values.password)

  const send = async (event) => {
    event.preventDefault()
    setError('')
    if (!form.check()) return fail()

    setStatus('busy')
    begin()
    const { name, email, password } = form.values
    const result = await signUp(email.trim(), password, name.trim())
    if (result.error) {
      setStatus('idle')
      setError(friendly(result.error))
      return fail()
    }
    if (result.needsConfirm) return confirmLater()
    setStatus('done')
    done()
  }

  return (
    <form onSubmit={send} noValidate className="auth-stagger space-y-4">
      {/* shown next to the avatar in the app, see lib/userName */}
      <AuthField
        label="Full Name"
        icon="user"
        autoComplete="name"
        placeholder="Your name"
        disabled={!supabase}
        {...form.field('name')}
      />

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
        autoComplete="new-password"
        placeholder="At least 6 characters"
        disabled={!supabase}
        {...form.field('password')}
      >
        {/* three bars that fill and change colour as the password gets stronger */}
        {form.values.password && (
          <div className={'auth-strength is-' + strength} aria-live="polite">
            <span />
            <span />
            <span />
            <em>{STRENGTH[strength]}</em>
          </div>
        )}
      </AuthField>

      {error && <AuthNote>{error}</AuthNote>}

      <AuthButton status={status} busyText="Creating your account">
        Create an account
      </AuthButton>

      <p className="auth-switch">
        Already have an account?{' '}
        <button type="button" className="auth-link" onClick={() => goTab('login')}>
          Log in
        </button>
      </p>
    </form>
  )
}

export default SignUpForm
