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

export const logOut = () => supabase.auth.signOut()
