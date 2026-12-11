// Wraps the pages that need a logged-in user (My Projects and the editor).
//
// While Supabase is still reading the saved session it shows a short
// loading screen. A visitor who is not logged in is sent to /login, and the
// address they wanted goes along, so the log in popup can send them on to it
// afterwards. The # part is kept too, because share links live there.

import { Navigate, useLocation } from 'react-router'
import useAuthStore from '../store/useAuthStore.jsx'

const RequireAuth = ({ children }) => {
  const user = useAuthStore((state) => state.user)
  const ready = useAuthStore((state) => state.ready)
  const location = useLocation()

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-400">
        Loading...
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.hash }} />
  }

  return children
}

export default RequireAuth
