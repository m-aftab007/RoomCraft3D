// The editor workspace: top bar, sidebar, work area and status bar.
//
// It opens a design in one of two ways:
//   /editor/<id>          a project from the user's cloud projects
//   /editor#design=...    a share link; it becomes a new project on Save
// Plain /editor with neither has nothing to show, so it goes to My Projects.

import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router'
import TopBar from '../components/editor/TopBar.jsx'
import Sidebar from '../components/editor/Sidebar.jsx'
import CanvasArea from '../components/editor/CanvasArea.jsx'
import StatusBar from '../components/editor/StatusBar.jsx'
import useEditorKeys from '../hooks/useEditorKeys.jsx'
import useRoomStore, { hasUnsavedChanges } from '../store/useRoomStore.jsx'
import useEditorStore from '../store/useEditorStore.jsx'
import { readShareLink } from '../store/roomFile.jsx'
import { getProject, toDesign } from '../lib/projects.jsx'

// a full-screen message while the project loads, or when it cannot
const Screen = ({ children }) => (
  <div className="themed flex h-screen flex-col items-center justify-center gap-4 bg-slate-950 text-sm text-slate-400">
    {children}
  </div>
)

const EditorPage = () => {
  const { projectId } = useParams()
  const location = useLocation()
  const loadDesign = useRoomStore((state) => state.loadDesign)

  // When a shared design is saved for the first time, the top bar moves to
  // its new /editor/<id> address with this flag: the room in the store is
  // already that project, so loading it again would only throw away undo.
  const [alreadyLoaded] = useState(() => location.state?.alreadyLoaded === true)
  const [describe] = useState(() => location.state?.describe === true)

  // 'loading', 'ready' or 'failed'. It is about this page opening, not about
  // the room, so it is local state.
  const [status, setStatus] = useState(projectId && !alreadyLoaded ? 'loading' : 'ready')
  // read once: is there a design in the address?
  const [shared] = useState(() => (projectId ? null : readShareLink()))

  // the shortcuts are switched on here so they only work while the editor is open
  useEditorKeys()

  // a panel that is open belongs to this room, the next one starts without
  useEffect(() => () => useEditorStore.getState().setArranging(false), [])

  // Before closing the tab or reloading with unsaved changes to a project,
  // the browser asks "Leave site?". (Browsers show their own wording.)
  useEffect(() => {
    const warn = (event) => {
      const room = useRoomStore.getState()
      if (room.projectId && hasUnsavedChanges(room)) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  // a newly opened room is zoomed to fit the screen (see PlanCanvas)
  const requestFit = useEditorStore((state) => state.requestFit)

  useEffect(() => {
    if (shared) {
      loadDesign(shared)
      requestFit()
      return
    }
    if (!projectId || alreadyLoaded) return

    // cancelled stops an old request from loading its project after the
    // user has already gone to another page
    let cancelled = false
    getProject(projectId)
      .then((row) => {
        if (cancelled) return
        loadDesign(toDesign(row), row.id)
        requestFit()
        // a new project whose room is going to be described (NameDialog)
        if (describe) useEditorStore.getState().setArranging(true)
        setStatus('ready')
      })
      .catch(() => {
        if (!cancelled) setStatus('failed')
      })
    return () => {
      cancelled = true
    }
  }, [projectId, shared, alreadyLoaded, describe, loadDesign, requestFit])

  if (!projectId && !shared) return <Navigate to="/projects" replace />

  if (status === 'loading') return <Screen>Opening project...</Screen>

  if (status === 'failed') {
    return (
      <Screen>
        <p className="text-base text-slate-200">This project could not be opened.</p>
        <p>It may have been deleted, or it belongs to another account.</p>
        <Link to="/projects" className="text-brand-400 hover:text-brand-300">
          Back to My Projects
        </Link>
      </Screen>
    )
  }

  return (
    // h-screen makes the editor exactly as tall as the window, like a desktop
    // app, so the page itself never scrolls. "themed" lets the light theme
    // in index.css recolour it.
    <div className="themed flex h-screen flex-col bg-slate-950 text-white">
      <TopBar />
      {/* min-h-0 lets this row shrink, otherwise a long sidebar list would push the status bar off screen */}
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <CanvasArea />
      </div>
      <StatusBar />
    </div>
  )
}

export default EditorPage
