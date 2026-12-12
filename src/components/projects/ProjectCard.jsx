// One project on the My Projects page: a 3D picture of its room, its name and
// when it was last changed. Clicking the card opens it in the editor; the
// ⋮ button opens a small menu to rename, copy or delete it.
//
// On hover the card lifts, the picture zooms in a little and an "Open"
// label appears over it. The menu is Base UI's Menu: it handles the arrow
// keys, Esc and clicking outside.
//
// ProjectCardSkeleton is a grey stand-in with a shimmer, shown while the
// list is loading.

import { Link } from 'react-router'
import { Menu } from '@base-ui/react/menu'
import Icon from '../Icon.jsx'
import timeAgo from '../../lib/timeAgo.jsx'
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription } from '../ui/Empty.jsx'

const menuItem =
  'flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-sm outline-none data-highlighted:bg-slate-800 data-highlighted:text-slate-50'

const card =
  'group relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-500/40 hover:shadow-[0_18px_40px_-18px_rgba(59,130,246,0.45)]'

// duplicating: true while a copy of this project is being made. A dark
// layer with a spinner covers the picture, and the menu waits.
const ProjectCard = ({ project, duplicating, onRename, onDuplicate, onDelete }) => {
  return (
    <div className={card}>
      {duplicating && (
        // the spinner is .modal-spinner from Modal.css (loaded with the page's popups)
        <div
          role="status"
          className="absolute inset-x-0 top-0 z-10 flex aspect-8/5 flex-col items-center justify-center gap-2 bg-[rgb(6_11_29/0.6)] text-sm font-medium text-[#fff] backdrop-blur-[2px]"
        >
          <span className="modal-spinner h-6! w-6!" aria-hidden="true" />
          Duplicating…
        </div>
      )}
      <Link
        to={`/editor/${project.id}`}
        className="block outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        {/* aspect-8/5 matches the 480 × 300 pictures made by three/makeThumbnail.
            The soft backdrop (app-backdrop) shows around the see-through picture. */}
        <div className="app-backdrop relative flex aspect-8/5 items-center justify-center overflow-hidden">
          {project.thumbnail ? (
            <img
              src={project.thumbnail}
              alt=""
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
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

          {/* the "Open" label that rises in on hover */}
          <span className="absolute bottom-3 left-1/2 flex -translate-x-1/2 translate-y-2 items-center gap-1.5 rounded-full bg-linear-to-r from-blue-600 to-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            Open
            <Icon name="arrow" className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="px-4 py-3 pr-12">
          <p className="truncate font-semibold text-slate-50">{project.name}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {project.room_name} · Edited {timeAgo(project.updated_at)}
          </p>
        </div>
      </Link>

      <Menu.Root>
        <Menu.Trigger
          aria-label="Project actions"
          disabled={duplicating}
          className="absolute right-2.5 bottom-3.5 grid h-8 w-8 place-items-center rounded-lg text-lg leading-none text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 data-popup-open:bg-slate-800"
        >
          ⋮
        </Menu.Trigger>
        <Menu.Portal>
          {/* outside the page's "themed" element, so it carries that class itself */}
          <Menu.Positioner side="bottom" align="end" sideOffset={6} className="themed z-50">
            <Menu.Popup className="w-44 origin-(--transform-origin) rounded-xl border border-slate-700 bg-slate-900 p-1 text-slate-300 shadow-xl transition-[opacity,scale] duration-150 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
              <Menu.Item onClick={() => onRename(project)} className={menuItem}>
                <Icon name="pencil" className="h-4 w-4" />
                Rename
              </Menu.Item>
              <Menu.Item onClick={() => onDuplicate(project)} className={menuItem}>
                <Icon name="copy" className="h-4 w-4" />
                Duplicate
              </Menu.Item>
              <div className="my-1 h-px bg-slate-800" />
              <Menu.Item
                onClick={() => onDelete(project)}
                className={menuItem + ' text-red-400 data-highlighted:bg-red-500/10 data-highlighted:text-red-400'}
              >
                <Icon name="trash" className="h-4 w-4" />
                Delete
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </div>
  )
}

// a stand-in card while the list loads; the shimmer is in index.css
export const ProjectCardSkeleton = () => (
  <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900" aria-hidden="true">
    <div className="skeleton aspect-8/5" />
    <div className="space-y-2 px-4 py-4">
      <div className="skeleton h-4 w-2/3 rounded" />
      <div className="skeleton h-3 w-1/2 rounded" />
    </div>
  </div>
)

export default ProjectCard
