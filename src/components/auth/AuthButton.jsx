// The main button of each form in the log in popup.
//
// status:
//   'idle'  the label (children)
//   'busy'  a spinning gradient ring and the busy text (e.g. "Logging in")
//   'done'  the button turns green and a tick draws itself, just before the
//           popup closes
// The looks and the spinner are in AuthModal.css.

const AuthButton = ({ status = 'idle', busyText, children }) => {
  return (
    <button
      type="submit"
      className={'auth-submit is-' + status}
      disabled={status !== 'idle'}
      aria-busy={status === 'busy'}
    >
      {status === 'idle' && <span>{children}</span>}

      {status === 'busy' && (
        <span className="flex items-center gap-2.5">
          <span className="auth-spinner" aria-hidden="true" />
          {busyText}
        </span>
      )}

      {status === 'done' && (
        <svg viewBox="0 0 24 24" className="auth-tick" aria-label="Done">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      )}
    </button>
  )
}

export default AuthButton
