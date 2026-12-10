// One project on the My Projects page: a 3D picture of its room, its name and
// when it was last changed. Clicking the card opens it in the editor; the
// ⋮ button opens a small menu to rename, copy or delete it.

import { useState } from 'react'
import { Link } from 'react-router'
import Icon from '../Icon.jsx'
import timeAgo from '../../lib/timeAgo.jsx'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from '../ui/Empty.jsx'

const menuItem = 'block w-full px-4 py-2 text-left text-sm hover:bg-slate-700'

const ProjectCard = ({ project, onRename, onDuplicate, onDelete }) => {
  // whether this card's menu is open only matters to this card
  const [menuOpen, setMenuOpen] = useState(false)

  // closes the menu before doing what was picked
  const pick = (action) => () => {
    setMenuOpen(false)
    action(project)
  }

  return (
    <div className="group relative rounded-lg border border-slate-800 bg-slate-900 hover:border-slate-600">
      <Link to={`/editor/${project.id}`} className="block">
        {/* aspect-[8/5] matches the 480 × 300 pictures made by three/makeThumbnail */}
        <div className="flex aspect-[8/5] items-center justify-center overflow-hidden rounded-t-lg bg-slate-950">
          {project.thumbnail ? (
            <img src={project.thumbnail} alt="" className="h-full w-full object-cover" />
          ) : (
            // No picture: the room is empty, or it was never saved from the
            // editor. The smaller padding and text fit the card's picture area.
            <Empty className="p-4">
              <EmptyHeader className="gap-1">
                <EmptyMedia className="mb-1 size-10">
                  <Icon name="cube" className="h-5 w-5" />
                </EmptyMedia>
                <EmptyTitle className="text-sm">Nothing here yet</EmptyTitle>
                <EmptyDescription className="text-xs">Open it to draw your room.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </div>
        <div className="px-4 py-3 pr-10">
          <p className="truncate font-medium text-white">{project.name}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {project.room_name} · Edited {timeAgo(project.updated_at)}
          </p>
        </div>
      </Link>

      <button
        type="button"
        title="More"
        onClick={() => setMenuOpen(!menuOpen)}
        className="absolute right-2 bottom-3 rounded px-2 py-1 text-lg leading-none text-slate-400 hover:bg-slate-800 hover:text-white"
      >
        ⋮
      </button>

      {menuOpen && (
        <>
          {/* an invisible layer over the page, so a click anywhere else closes the menu */}
          <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
          <div className="absolute right-2 bottom-12 z-20 w-36 overflow-hidden rounded-md border border-slate-700 bg-slate-800 py-1 text-slate-200 shadow-xl">
            <button type="button" onClick={pick(onRename)} className={menuItem}>
              Rename
            </button>
            <button type="button" onClick={pick(onDuplicate)} className={menuItem}>
              Duplicate
            </button>
            <button type="button" onClick={pick(onDelete)} className={`${menuItem} text-red-400`}>
              Delete
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default ProjectCard
