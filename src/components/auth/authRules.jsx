// The checks and wording the log in popup uses, kept apart from the forms so
// every form says the same thing in the same way.
//
// Each check gets the field's text and returns what is wrong with it, or ''
// when it is fine. Supabase checks again on its side; these only catch the
// mistakes before a round trip.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const MIN_PASSWORD = 6 // Supabase's own minimum

export const checkEmail = (value) => {
  if (!value.trim()) return 'Enter your email address.'
  if (!EMAIL.test(value.trim())) return "That doesn't look like an email address."
  return ''
}

export const checkPassword = (value) => {
  if (!value) return 'Enter your password.'
  if (value.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`
  return ''
}

export const checkName = (value) => (value.trim() ? '' : 'Tell us your name.')

// How strong a new password looks, 0 to 3, for the bar under the sign up
// password. Only a hint: any password Supabase accepts can be used.
export const passwordStrength = (value) => {
  if (value.length < MIN_PASSWORD) return value ? 1 : 0
  let score = 1
  if (value.length >= 10) score++
  if (/[a-z]/.test(value) && /[A-Z0-9]/.test(value) && /[^a-zA-Z0-9]/.test(value)) score++
  else if (/[a-z]/.test(value) && /[A-Z]/.test(value) && /[0-9]/.test(value)) score++
  return Math.min(score, 3)
}

// Supabase's messages, in plainer words. Anything not listed is shown as is.
const friendlier = {
  'Invalid login credentials': 'Wrong email or password. Please try again.',
  'Email not confirmed': 'Please confirm your email first, the link is in your inbox.',
  'User already registered': 'An account with this email already exists. Try logging in.',
  'Failed to fetch': 'Could not reach the server. Check your connection and try again.',
}

export const friendly = (message) => friendlier[message] || message
