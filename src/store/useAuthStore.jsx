// Who is logged in.
//
// ready is false for the first moment after the page opens, while Supabase
// reads the saved session from the browser. Pages wait for it, so a user who
// is logged in is not sent to the log in popup for a split second.

import { create } from 'zustand'
import supabase from '../lib/supabase.jsx'

const useAuthStore = create((set) => ({
  user: null, // the Supabase user ({ id, email, ... }), or null
  ready: false,

  // Starts following the login state and returns a function that stops.
  // Supabase calls back once at the start with the saved session, and again
  // on every log in, log out and session renewal, also from other tabs.
  listen: () => {
    if (!supabase) {
      set({ ready: true })
      return () => {}
    }
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      set({ user: session?.user ?? null, ready: true })
    })
    return () => data.subscription.unsubscribe()
  },
}))

export default useAuthStore
