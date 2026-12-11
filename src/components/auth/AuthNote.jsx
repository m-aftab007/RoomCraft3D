// A message across the whole form of the log in popup: red for a problem
// (wrong password, no connection), green for good news (reset email sent).
// role="alert" makes screen readers read it out as soon as it appears.

import Icon from '../Icon.jsx'

const AuthNote = ({ type = 'error', children }) => {
  return (
    <p role="alert" className={'auth-note auth-note--' + type}>
      <Icon name={type === 'error' ? 'alert' : 'checkCircle'} className="h-5 w-5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

export default AuthNote
