import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route } from 'react-router'
import LandingPage from './pages/LandingPage.jsx'
import RequireAuth from './components/RequireAuth.jsx'
import useAuthStore from './store/useAuthStore.jsx'
import Toaster from './components/ui/Toast.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

// My Projects, the Studio and the editor are downloaded only when someone
// goes to them, so a visitor who only reads the landing page does not wait
// for their code.
const ProjectsPage = lazy(() => import('./pages/ProjectsPage.jsx'))
const EditorPage = lazy(() => import('./pages/EditorPage.jsx'))
const StudioPage = lazy(() => import('./pages/StudioPage.jsx'))
const DesignerPage = lazy(() => import('./pages/DesignerPage.jsx'))
const ModelsPage = lazy(() => import('./pages/ModelsPage.jsx'))
const ImagesPage = lazy(() => import('./pages/ImagesPage.jsx'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'))

// shown for the moment a page's code is downloading: the same backdrop the
// page itself is drawn on, so the switch does not flash
const PageLoading = () => <div className="app-backdrop min-h-screen" />

// App decides which screen is shown for which address, and starts following
// the login state once for the whole app. Toaster shows the toast messages
// (components/ui/Toast) on every page.
const App = () => {
  useEffect(() => useAuthStore.getState().listen(), [])

  return (
    <Toaster>
      {/* a page that crashes shows a message instead of a blank screen */}
      <ErrorBoundary>
        <Suspense fallback={<PageLoading />}>
          <Routes>
            {/* /login and /signup are the landing page with the log in popup
              on top (LandingPage.jsx). They sit inside one route, so moving
              between the three keeps the landing page as it is. */}
            <Route path="/" element={<LandingPage />}>
              <Route index element={null} />
              <Route path="login" element={null} />
              <Route path="signup" element={null} />
            </Route>
            <Route
              path="/projects"
              element={
                <RequireAuth>
                  <ProjectsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/studio"
              element={
                <RequireAuth>
                  <StudioPage />
                </RequireAuth>
              }
            />
            <Route
              path="/studio/designer"
              element={
                <RequireAuth>
                  <DesignerPage />
                </RequireAuth>
              }
            />
            <Route
              path="/studio/models"
              element={
                <RequireAuth>
                  <ModelsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/studio/images"
              element={
                <RequireAuth>
                  <ImagesPage />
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
            {/* any other address: the 404 page */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </Toaster>
  )
}

export default App
