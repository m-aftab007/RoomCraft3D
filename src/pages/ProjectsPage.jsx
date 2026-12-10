// My Projects: the page a user lands on after logging in.
// It lists all of their projects, newest first, and is the way into the
// editor, either by opening a project or by starting a new one.

import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Icon from '../components/Icon.jsx'
import AnimatedThemeToggler from '../components/AnimatedThemeToggler.jsx'
import UserCard from '../components/projects/UserCard.jsx'
import AuroraBackground from '../components/effects/AuroraBackground.jsx'
import ProjectCard from '../components/projects/ProjectCard.jsx'
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
  EmptyContent,
} from '../components/ui/Empty.jsx'
import NameDialog from '../components/projects/NameDialog.jsx'
import useAuthStore from '../store/useAuthStore.jsx'
import useProjectsStore from '../store/useProjectsStore.jsx'
import { logOut } from '../lib/auth.jsx'

const ProjectsPage = () => {
  const navigate = useNavigate()
  const user = useAuthStore((state) => state.user)
  const projects = useProjectsStore((state) => state.projects)
  const loading = useProjectsStore((state) => state.loading)
  const error = useProjectsStore((state) => state.error)
  const load = useProjectsStore((state) => state.load)
  const create = useProjectsStore((state) => state.create)
  const rename = useProjectsStore((state) => state.rename)
  const duplicate = useProjectsStore((state) => state.duplicate)
  const remove = useProjectsStore((state) => state.remove)

  // Which popup is open: null, 'new', or the project being renamed.
  // Only this page cares, so it is local state.
  const [dialog, setDialog] = useState(null)

  // fetch the list each time the page opens, so it is never out of date
  useEffect(() => {
    load()
  }, [load])

  const handleCreate = async ({ name, roomName }) => {
    const id = await create(name, roomName)
    if (id) navigate(`/editor/${id}`)
    else setDialog(null) // the error is shown at the top of the page
  }

  const handleRename = async ({ name }) => {
    await rename(dialog.id, name)
    setDialog(null)
  }

  // the browser's own confirm box is enough for a yes or no question
  const handleDelete = (project) => {
    if (window.confirm(`Delete "${project.name}"? This cannot be undone.`)) remove(project.id)
  }

  // after logging out, go back to the landing page
  const handleLogOut = async () => {
    await logOut()
    navigate('/')
  }

  const isEmpty = !loading && projects.length === 0

  return (
    // "themed" lets the light theme in index.css recolour this page.
    // "isolate" keeps the aurora (-z-10) in front of this background colour.
    <div className="themed isolate min-h-screen bg-slate-950 text-white">
      <AuroraBackground />
      <header className="flex h-14 items-center justify-between border-b border-slate-800 bg-slate-900 px-6">
        <Link to="/" className="text-xl font-bold">
          RoomCraft3D
        </Link>
        <div className="flex items-center gap-4 text-sm">
          {/* the avatar instead of the full email, which its card shows on hover or click */}
          <UserCard user={user} projectCount={projects.length} />
          <AnimatedThemeToggler className="rounded p-2 text-slate-400 hover:bg-slate-800 hover:text-white" />
          <button
            type="button"
            onClick={handleLogOut}
            className="rounded border border-slate-700 px-3 py-1.5 text-slate-200 hover:border-slate-500"
          >
            Log out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">My Projects</h1>
          {!isEmpty && (
            <button
              type="button"
              onClick={() => setDialog('new')}
              className="flex items-center gap-2 rounded bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
            >
              <Icon name="plus" className="h-4 w-4" />
              New project
            </button>
          )}
        </div>

        {error && (
          <p className="mt-6 flex items-center justify-between rounded border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
            <button type="button" onClick={load} className="underline hover:text-white">
              Try again
            </button>
          </p>
        )}

        {loading && projects.length === 0 && (
          <p className="mt-10 text-sm text-slate-400">Loading your projects...</p>
        )}

        {isEmpty && !error && (
          <Empty className="mt-10 border border-dashed border-slate-700">
            <EmptyHeader>
              <EmptyMedia>
                <Icon name="home" className="h-6 w-6" />
              </EmptyMedia>
              <EmptyTitle>You have no projects yet</EmptyTitle>
              <EmptyDescription>Start one and draw your first room.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <button
                type="button"
                onClick={() => setDialog('new')}
                className="rounded bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400"
              >
                Create your first project
              </button>
            </EmptyContent>
          </Empty>
        )}

        {projects.length > 0 && (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {projects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onRename={setDialog}
                onDuplicate={(p) => duplicate(p.id)}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </main>

      {dialog === 'new' && (
        <NameDialog
          title="New project"
          button="Create"
          withRoom
          onSubmit={handleCreate}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog && dialog !== 'new' && (
        <NameDialog
          title="Rename project"
          button="Rename"
          initialName={dialog.name}
          onSubmit={handleRename}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  )
}

export default ProjectsPage
