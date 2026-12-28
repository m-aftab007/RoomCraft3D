// My Projects: the page a user lands on after logging in.
// It lists all of their projects, newest first, and is the way into the
// editor, either by opening a project or by starting a new one.
//
// Above the grid: a welcome line, and once there are more than a few
// projects, a search box and the sort switch. The grid starts with the
// "New project" tile. Deleting asks first in a ConfirmDialog, whose button
// has to be held down. Below the projects are the ways into the AI Studio.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Icon from '../components/Icon.jsx'
import BrandLogo from '../components/BrandLogo.jsx'
import AnimatedThemeToggler from '../components/AnimatedThemeToggler.jsx'
import PopButton from '../components/ui/PopButton.jsx'
import Segmented from '../components/ui/Segmented.jsx'
import UserCard from '../components/projects/UserCard.jsx'
import ProjectCard, { ProjectCardSkeleton } from '../components/projects/ProjectCard.jsx'
import NewProjectTile from '../components/projects/NewProjectTile.jsx'
import ToolRow from '../components/studio/ToolRow.jsx'
import ConfirmDialog from '../components/projects/ConfirmDialog.jsx'
import GridGlow from '../components/effects/GridGlow.jsx'
import SmoothCursor from '../components/effects/SmoothCursor.jsx'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent } from '../components/ui/Empty.jsx'
import NameDialog from '../components/projects/NameDialog.jsx'
import useAuthStore from '../store/useAuthStore.jsx'
import useProjectsStore from '../store/useProjectsStore.jsx'
import { logOut } from '../lib/auth.jsx'
import { readDesignFile } from '../export/designFile.jsx'
import toast from '../lib/toast.jsx'
import userName from '../lib/userName.jsx'
import { wallsOf } from '../data/roomShapes.jsx'
import { DEFAULT_WALL_COLOR, DEFAULT_FLOOR_COLOR } from '../store/useRoomStore.jsx'

// the search box and sort switch only show from this many projects up
const TOOLS_FROM = 4

const sorts = [
  { id: 'recent', label: 'Last edited' },
  { id: 'name', label: 'Name' },
]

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

  // Which popup is open: null, 'new', or { rename } / { remove } with the
  // project. Only this page cares, so it is local state. The last project
  // is kept apart, so a closing popup keeps its text while it animates out.
  const [dialog, setDialog] = useState(null)
  // ids of the projects being copied right now; their cards show a spinner
  const [duplicating, setDuplicating] = useState([])
  const [target, setTarget] = useState(null)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('recent')

  const openFor = (kind) => (project) => {
    setTarget(project)
    setDialog(kind)
  }

  // The projects that match the search, in the chosen order:
  //   Last edited  newest change first, the order the database sends them in
  //   Name         A to Z, ignoring capitals. numeric sorts the numbers in
  //                names as numbers, so "copy (2)" comes before "copy (10)".
  const shown = useMemo(() => {
    const words = search.trim().toLowerCase()
    const found = projects.filter((p) => `${p.name} ${p.room_name}`.toLowerCase().includes(words))
    return sort === 'name'
      ? [...found].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }))
      : found
  }, [projects, search, sort])

  // fetch the list each time the page opens, so it is never out of date
  useEffect(() => {
    load()
  }, [load])

  // A project started from a room shape gets its walls, and a 3D picture
  // for its card made the same way as when saving (loaded only when needed).
  // One that is going to be described opens with the box to do that.
  const handleCreate = async ({ name, roomName, shape, describe }) => {
    let design, thumbnail
    if (shape) {
      design = {
        wallColor: DEFAULT_WALL_COLOR,
        floorColor: DEFAULT_FLOOR_COLOR,
        walls: wallsOf(shape.corners),
        openings: [],
        furniture: [],
      }
      const { default: makeThumbnail } = await import('../three/makeThumbnail.jsx')
      thumbnail = await makeThumbnail(design)
    }
    const id = await create(name, roomName, design, thumbnail)
    if (id) navigate(`/editor/${id}`, { state: { describe } })
    else setDialog(null) // the error is shown at the top of the page
  }

  const handleRename = async ({ name }) => {
    await rename(target.id, name)
    setDialog(null)
  }

  // Copying takes a moment (the room and its picture are sent again), so the
  // card shows "Duplicating…" until the copy is in, then a toast says so.
  const handleDuplicate = async (project) => {
    setDuplicating((ids) => [...ids, project.id])
    const copyId = await duplicate(project.id)
    setDuplicating((ids) => ids.filter((id) => id !== project.id))
    if (copyId) {
      toast.add({ type: 'success', title: 'Project duplicated', description: `A copy of "${project.name}" was added.` })
    }
  }

  // Runs the moment the hold-to-delete bar is full: the popup closes and the
  // card is gone straight away (see remove in useProjectsStore). Only if the
  // database refuses does the project come back, with an error toast.
  const handleDelete = async () => {
    const project = target
    setDialog(null)
    toast.add({ type: 'success', title: 'Project deleted', description: `"${project.name}" is gone.` })
    const gone = await remove(project.id)
    if (!gone) {
      toast.add({
        type: 'error',
        title: 'Could not delete',
        description: `"${project.name}" is back in your list. Please try again.`,
      })
    }
  }

  // Import: the user picks the SVG or the JSON made by Export. Its design becomes a new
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
    // "themed" lets the light theme in index.css recolour this page, and
    // app-backdrop gives it the same soft glow as the editor's work area.
    // isolate keeps the GridGlow (the footer's mouse-lit grid) behind the content.
    <div className="themed app-backdrop relative isolate min-h-screen text-white">
      <GridGlow />
      {/* the gliding pointer of the landing page: an arrow that turns into a
          hand over cards and buttons, and hides when the mouse leaves */}
      <SmoothCursor />
      <header className="flex h-14 items-center justify-between border-b border-slate-800 bg-slate-900/80 px-6 backdrop-blur max-sm:px-4">
        <Link to="/" className="flex items-center">
          <BrandLogo className="h-9 sm:h-10" />
        </Link>
        <div className="flex items-center gap-4 text-sm max-sm:gap-3">
          <Link to="/studio" className="flex items-center gap-1.5 font-semibold text-brand-300 transition-colors hover:text-brand-200">
            <Icon name="wand" className="h-4 w-4" />
            <span>
              <span className="max-sm:hidden">AI </span>Studio
            </span>
          </Link>
          <AnimatedThemeToggler />
          {/* the avatar instead of the full email, which its card shows on
              hover or click, together with the Log out button */}
          <UserCard user={user} projectCount={projects.length} onLogOut={handleLogOut} />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-50">My Projects</h1>
            <p className="mt-1 text-sm text-slate-400">
              Welcome back, <span className="font-medium text-slate-200">{userName(user)}</span>
              {projects.length > 0 && ` · ${projects.length === 1 ? '1 project' : `${projects.length} projects`}`}
            </p>
          </div>
          <div className="flex items-center gap-4">
            {/* the file picker is hidden; the button opens it */}
            <input ref={fileInput} type="file" accept=".svg,.json,image/svg+xml,application/json" onChange={handleImport} className="hidden" />
            <PopButton
              small
              quiet
              title="Open an SVG or JSON file exported from RoomCraft3D as a new project"
              onClick={() => fileInput.current.click()}
            >
              <Icon name="share" className="h-3.5 w-3.5" />
              Import
            </PopButton>
            {!isEmpty && (
              <PopButton onClick={() => setDialog('new')}>
                <Icon name="plus" className="h-4 w-4" />
                New project
              </PopButton>
            )}
          </div>
        </div>

        {projects.length >= TOOLS_FROM && (
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <label className="flex min-w-60 flex-1 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3 transition focus-within:border-brand-500 focus-within:shadow-[0_0_0_4px_rgba(224,156,51,0.18)] sm:max-w-xs">
              <Icon name="search" className="h-4 w-4 shrink-0 text-slate-500" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search projects"
                aria-label="Search projects"
                className="w-full bg-transparent py-2 text-sm text-slate-100 outline-none placeholder:text-slate-500"
              />
            </label>
            <div className="ml-auto">
              <Segmented options={sorts} value={sort} onChange={setSort} label="Sort projects" />
            </div>
          </div>
        )}

        {error && (
          <p className="mt-6 flex items-center justify-between rounded border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
            <button type="button" onClick={load} className="underline hover:text-white">
              Try again
            </button>
          </p>
        )}

        {/* stand-in cards with a shimmer while the list loads */}
        {loading && projects.length === 0 && (
          <div
            className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            aria-label="Loading your projects"
          >
            {[0, 1, 2].map((i) => (
              <ProjectCardSkeleton key={i} />
            ))}
          </div>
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
            {!search && <NewProjectTile onClick={() => setDialog('new')} />}
            {shown.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onRename={openFor('rename')}
                duplicating={duplicating.includes(project.id)}
                onDuplicate={handleDuplicate}
                onDelete={openFor('remove')}
              />
            ))}
          </div>
        )}

        {projects.length > 0 && search && shown.length === 0 && (
          <p className="mt-10 text-center text-sm text-slate-400">No project matches &ldquo;{search}&rdquo;.</p>
        )}

        {!loading && (
          <section className="mt-12" aria-labelledby="studio-heading">
            <h2 id="studio-heading" className="mb-4 text-lg font-bold text-slate-50">
              Or let the AI Studio help
            </h2>
            <ToolRow />
          </section>
        )}
      </main>

      {/* The popups stay rendered and are opened and closed with `open`, so
          they can animate out. key gives each opening fresh fields. */}
      <NameDialog open={dialog === 'new'} onSubmit={handleCreate} onClose={() => setDialog(null)} />
      <NameDialog
        key={target?.id}
        open={dialog === 'rename'}
        rename
        initialName={target?.name}
        onSubmit={handleRename}
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === 'remove'}
        title={`Delete "${target?.name}"?`}
        confirm="Delete"
        holdLabel="Hold to delete"
        onConfirm={handleDelete}
        onClose={() => setDialog(null)}
      >
        The project and its room are removed from your account. This cannot be undone.
      </ConfirmDialog>
    </div>
  )
}

export default ProjectsPage
