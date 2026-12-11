// The two password reset steps of the popup.
//
// ForgotForm   "Forgot password?": asks for the email and sends the link.
// NewPassword  opened from that link (/login?reset=1): the link has logged
//              the user in, so only the new password is asked for.
//
// Same shared props as LogInForm.jsx. linkWorked (NewPassword) is false when
// the link was old or already used, then there is nobody to change.

import { useState } from 'react'
import { sendPasswordReset, setNewPassword } from '../../lib/auth.jsx'
import AuthField from './AuthField.jsx'
import AuthButton from './AuthButton.jsx'
import AuthNote from './AuthNote.jsx'
import useAuthForm from './useAuthForm.jsx'
import { checkEmail, checkPassword, friendly } from './authRules.jsx'

export const ForgotForm = ({ email, onEmail, fail, onBack }) => {
  const form = useAuthForm({ email }, { email: checkEmail }, onEmail)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState('')

  const send = async (event) => {
    event.preventDefault()
    setError('')
    if (!form.check()) return fail()

    setStatus('busy')
    const address = form.values.email.trim()
    const failed = await sendPasswordReset(address)
    setStatus('idle')
    if (failed) {
      setError(friendly(failed))
      return fail()
    }
    setSentTo(address)
  }

  return (
    <form onSubmit={send} noValidate className="auth-stagger space-y-4">
      {sentTo ? (
        // Supabase does not say whether the account exists, so neither do we
        <AuthNote type="ok">If an account exists for {sentTo}, a reset link is on its way. Check your inbox.</AuthNote>
      ) : (
        <AuthField
          label="Email"
          icon="mail"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          {...form.field('email')}
        />
      )}

      {error && <AuthNote>{error}</AuthNote>}

      {!sentTo && (
        <AuthButton status={status} busyText="Sending link">
          Send reset link
        </AuthButton>
      )}

      <p className="auth-switch">
        <button type="button" className="auth-link" onClick={onBack}>
          Back to log in
        </button>
      </p>
    </form>
  )
}

export const NewPassword = ({ linkWorked, begin, done, fail, onForgot }) => {
  const form = useAuthForm({ password: '' }, { password: checkPassword })
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  const send = async (event) => {
    event.preventDefault()
    setError('')
    if (!form.check()) return fail()

    setStatus('busy')
    begin()
    const failed = await setNewPassword(form.values.password)
    if (failed) {
      setStatus('idle')
      setError(friendly(failed))
      return fail()
    }
    setStatus('done')
    done()
  }

  if (!linkWorked) {
    return (
      <div className="auth-stagger space-y-4">
        <AuthNote>This reset link has expired or was already used. Ask for a new one.</AuthNote>
        <p className="auth-switch">
          <button type="button" className="auth-link" onClick={onForgot}>
            Send a new link
          </button>
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={send} noValidate className="auth-stagger space-y-4">
      <AuthField
        label="New password"
        icon="lock"
        type="password"
        autoComplete="new-password"
        placeholder="At least 6 characters"
        {...form.field('password')}
      />

      {error && <AuthNote>{error}</AuthNote>}

      <AuthButton status={status} busyText="Saving">
        Save new password
      </AuthButton>
    </form>
  )
}
