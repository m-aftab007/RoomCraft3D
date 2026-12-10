import { useEffect } from 'react'
import { Routes, Route } from 'react-router'
import LandingPage from './pages/LandingPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ProjectsPage from './pages/ProjectsPage.jsx'
import EditorPage from './pages/EditorPage.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import useAuthStore from './store/useAuthStore.jsx'
import Toaster from './components/ui/Toast.jsx'

// App decides which screen is shown for which address, and starts following
// the login state once for the whole app. Toaster shows the toast messages
// (components/ui/Toast) on every page.
const App = () => {
  useEffect(() => useAuthStore.getState().listen(), [])

  return (
    <Toaster>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/projects"
          element={
            <RequireAuth>
              <ProjectsPage />
            </RequireAuth>
          }
        />
        {/* The two editor addresses get different keys, so moving from a
            share link to the saved project's address starts a fresh editor
            page instead of React reusing the old one with its old values. */}
        <Route
          path="/editor"
          element={
            <RequireAuth>
              <EditorPage key="shared" />
            </RequireAuth>
          }
        />
        <Route
          path="/editor/:projectId"
          element={
            <RequireAuth>
              <EditorPage key="cloud" />
            </RequireAuth>
          }
        />
      </Routes>
    </Toaster>
  )
}

export default App
