// One field of the log in popup: a label, an icon, the input and, under it,
// what is wrong with it.
//
// Password fields (type="password") also get:
//   - an eye button to show or hide what was typed
//   - a "Caps Lock is on" hint, a common reason for a wrong password
//
// Other props go straight to the <input> (name, value, onChange, onBlur,
// autoComplete, placeholder...). error comes from useAuthForm.

import { useId, useState } from 'react'
import Icon from '../Icon.jsx'

const AuthField = ({ label, icon, type = 'text', error, children, ...input }) => {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const [caps, setCaps] = useState(false)
  const password = type === 'password'

  // the key event knows whether Caps Lock is on
  const watchCaps = (event) => setCaps(event.getModifierState?.('CapsLock') ?? false)

  return (
    <div className="auth-field">
      <label htmlFor={id} className="auth-label">
        {label}
      </label>

      <div className={'auth-input-wrap' + (error ? ' has-error' : '')}>
        <Icon name={icon} className="auth-input-icon" />
        <input
          id={id}
          type={password && visible ? 'text' : type}
          className="auth-input"
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? id + '-error' : undefined}
          onKeyDown={password ? watchCaps : undefined}
          onKeyUp={password ? watchCaps : undefined}
          {...input}
          onBlur={(event) => {
            setCaps(false)
            input.onBlur?.(event)
          }}
        />
        {password && (
          <button
            type="button"
            className="auth-eye"
            onClick={() => setVisible(!visible)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
          >
            <Icon name={visible ? 'eyeOff' : 'eye'} className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>

      {/* extras under the input, like the strength bar */}
      {children}

      {error && (
        <p id={id + '-error'} className="auth-field-error">
          {error}
        </p>
      )}
      {!error && caps && <p className="auth-field-hint">Caps Lock is on</p>}
    </div>
  )
}

export default AuthField
