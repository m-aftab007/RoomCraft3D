// The name to show for a logged-in user, like "Rock Lee".
//
// Supabase keeps extra details of a user in user_metadata. A name can be in
// different keys depending on where it came from:
//   display_name  our sign-up form, or typed in the Supabase dashboard
//   full_name     some login providers, like Google
//   name          others
// A user without any of them gets the part of the email before the @, so
// there is always something to show.

const userName = (user) => {
  const meta = user?.user_metadata || {}
  const name = meta.display_name || meta.full_name || meta.name
  if (name && name.trim()) return name.trim()
  return (user?.email || '').split('@')[0]
}

export default userName
