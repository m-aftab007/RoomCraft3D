// My Projects: the page a user lands on after logging in.
// It lists all of their projects, newest first, and is the way into the
// editor, either by opening a project or by starting a new one.

import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Icon from '../components/Icon.jsx'
import BrandLogo from '../components/BrandLogo.jsx'
import AnimatedThemeToggler from '../components/AnimatedThemeToggler.jsx'
import PopButton from '../components/ui/PopButton.jsx'
import SlideButton from '../components/ui/SlideButton.jsx'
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
import { readDesignFile } from '../export/designFile.jsx'
import toast from '../lib/toast.jsx'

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
  const importDesign = useProjectsStore((state) => state.importDesign)
  // the hidden file picker behind the Import button
  const fileInput = useRef(null)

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

  // Import: the user picks an SVG made by Export. Its design becomes a new
  // project, with a 3D picture for its card, and opens in the editor.
  const handleImport = async (e) => {
    const file = e.target.files[0]
    e.target.value = '' // so picking the same file again still counts
    if (!file) return

    const work = (async () => {
      const design = await readDesignFile(file)
      // made the same way as when saving (loaded only when needed)
      const { default: makeThumbnail } = await import('../three/makeThumbnail.jsx')
      const id = await importDesign(design, await makeThumbnail(design))
      if (!id) throw new Error('The project could not be saved.')
      return id
    })()

    try {
      const id = await toast.promise(work, {
        loading: { title: 'Importing…', description: file.name },
        success: { type: 'success', title: 'Design imported', description: 'Opening it in the editor.' },
        error: (error) => ({ type: 'error', title: 'Could not import', description: error.message }),
      })
      navigate(`/editor/${id}`)
    } catch {
      // the toast has already said what went wrong
    }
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
        <Link to="/" className="flex items-center">
          <BrandLogo className="h-10" />
        </Link>
        <div className="flex items-center gap-4 text-sm">
          {/* the avatar instead of the full email, which its card shows on hover or click */}
          <UserCard user={user} projectCount={projects.length} />
          <AnimatedThemeToggler />
          <SlideButton icon="logOut" small onClick={handleLogOut}>
            Log out
          </SlideButton>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">My Projects</h1>
          <div className="flex items-center gap-4">
            {/* the file picker is hidden; the button opens it */}
            <input ref={fileInput} type="file" accept=".svg,image/svg+xml" onChange={handleImport} className="hidden" />
            {!isEmpty && (
              <PopButton onClick={() => setDialog('new')}>
                <Icon name="plus" className="h-4 w-4" />
                New project
              </PopButton>
            )}
            {/* the same yellow button as New project, only smaller */}
            <PopButton
              small
              title="Open an SVG exported from RoomCraft3D as a new project"
              onClick={() => fileInput.current.click()}
            >
              <Icon name="share" className="h-3.5 w-3.5" />
              Import
            </PopButton>
          </div>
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
              <PopButton onClick={() => setDialog('new')}>Create your first project</PopButton>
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
