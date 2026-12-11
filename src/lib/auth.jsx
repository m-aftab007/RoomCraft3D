// Logging in, signing up and logging out, through Supabase Auth.
//
// Supabase does the hard parts: it hashes and checks passwords, and keeps
// the login (the session) in the browser's localStorage, renewing it when
// it runs out. These functions only pass the form values on.
//
// Each one returns an error message for the form to show, or null when it
// worked. Who is logged in is not returned here: useAuthStore hears about
// every change from Supabase and updates itself.

import supabase from './supabase.jsx'

export const logIn = async (email, password) => {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  return error ? error.message : null
}

// When "Confirm email" is on in Supabase, a new account gets no session
// until the link in the email is clicked. needsConfirm tells the form to
// say so, instead of seeming to do nothing.
//
// The name goes in the user's metadata as display_name, the same key the
// Supabase dashboard uses, so it is shown next to the avatar (lib/userName).
export const signUp = async (email, password, name) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: name } },
  })
  if (error) return { error: error.message }
  return { error: null, needsConfirm: !data.session }
}

// "Forgot password?": Supabase emails a link that logs the user in for a
// password change. It comes back to /login?reset=1, where the log in popup
// shows the "Set a new password" form instead (components/auth).
// That address must be in Supabase -> Authentication -> URL Configuration ->
// Redirect URLs, otherwise Supabase sends the link to the Site URL instead.
export const sendPasswordReset = async (email) => {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + '/login?reset=1',
  })
  return error ? error.message : null
}

// Saves the new password for the user the reset link logged in.
export const setNewPassword = async (password) => {
  const { error } = await supabase.auth.updateUser({ password })
  return error ? error.message : null
}

export const logOut = () => supabase.auth.signOut()
