// Top bar of the editor: logo, project and room name, view switch and the
// actions. On a phone the buttons are icons, and the logo, the names and the
// theme switch (it is also in My Projects) are left out.

import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Icon from '../Icon.jsx'
import BrandLogo from '../BrandLogo.jsx'
import Icon3D from '../Icon3D.jsx'
import ViewToggle from './ViewToggle.jsx'
import LeaveDialog from './LeaveDialog.jsx'
import AnimatedThemeToggler from '../AnimatedThemeToggler.jsx'
import ShareButton from '../ui/ShareButton.jsx'
import SaveButton from '../ui/SaveButton.jsx'
import useRoomStore, { hasUnsavedChanges } from '../../store/useRoomStore.jsx'
import { saveToCloud, makeShareLink, getDesign } from '../../store/roomFile.jsx'
import toast from '../../lib/toast.jsx'

// disabled:... greys a button out and switches its hover effect off.
// active:... is the press: while held down the button shrinks and darkens,
// and the arrow inside turns (see arrowTurn), then both spring back.
const iconButton =
  'group rounded p-1.5 text-slate-400 transition duration-150 hover:bg-slate-800 hover:text-white active:scale-85 active:bg-slate-700 active:duration-50 disabled:pointer-events-none disabled:opacity-40'
// the undo arrow turns back (left), the redo arrow turns forward (right).
// The arrows are glossy 3D icons (Icon3D), which also lift on hover.
const arrowTurn = {
  undo: 'h-6 w-6 group-active:-rotate-30',
  redo: 'h-6 w-6 group-active:rotate-30',
}

const TopBar = () => {
  const navigate = useNavigate()
  // true while a save is on its way, so the button cannot be pressed twice
  const [saving, setSaving] = useState(false)
  // true while the export zip is being made, so it is not started twice
  const [exporting, setExporting] = useState(false)
  // true while the "Save changes?" popup is open
  const [leaveOpen, setLeaveOpen] = useState(false)
  const projectName = useRoomStore((state) => state.projectName)
  const roomName = useRoomStore((state) => state.roomName)
  const setProjectName = useRoomStore((state) => state.setProjectName)
  const undo = useRoomStore((state) => state.undo)
  const redo = useRoomStore((state) => state.redo)
  // true or false, so the bar only renders again when a button has to switch on or off
  const canUndo = useRoomStore((state) => state.past.length > 0)
  const canRedo = useRoomStore((state) => state.future.length > 0)

  // Puts the share link on the clipboard and says so in a toast.
  // The browser can refuse clipboard access, that is what the catch is for.
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(makeShareLink())
      toast.add({
        type: 'success',
        title: 'Link copied to clipboard',
        description: 'Anyone with the link can open a copy of this design.',
      })
    } catch {
      toast.add({
        type: 'error',
        title: 'Could not copy the link',
        description: 'Your browser did not allow access to the clipboard.',
      })
    }
  }

  // Export: a zip with the 2D plan, a 3D picture and an SVG that can be
  // imported again (export/exportZip). The 3D picture takes a few seconds,
  // so a toast says what is happening and turns into "ready" or an error.
  // The export code is loaded only now, because it brings Three.js with it.
  const handleExport = async () => {
    setExporting(true)
    const work = import('../../export/exportZip.jsx').then(({ default: exportZip }) => exportZip(getDesign()))
    try {
      await toast.promise(work, {
        loading: { title: 'Preparing export…', description: 'Drawing the 2D plan and the 3D view.' },
        success: {
          type: 'success',
          title: 'Export ready',
          description: 'The zip has the 2D plan, a 3D picture and an SVG you can import again.',
        },
        error: { type: 'error', title: 'Could not export', description: 'Please try again.' },
      })
    } catch {
      // the toast has already said so
    }
    setExporting(false)
  }

  // Going back to My Projects throws away changes that were not saved, so
  // the back arrow and the logo first ask (LeaveDialog). Without unsaved
  // changes the link just goes. A design from a share link is not asked
  // about, the same as when the tab is closed (see EditorPage).
  const confirmLeave = (e) => {
    const room = useRoomStore.getState()
    if (room.projectId && hasUnsavedChanges(room)) {
      e.preventDefault()
      setLeaveOpen(true)
    }
  }

  // "Save & leave": only goes once the save worked. If it fails, the popup
  // stays open and a toast says why, so nothing is lost.
  const saveAndLeave = async () => {
    try {
      await saveToCloud()
      useRoomStore.getState().markSaved()
      toast.add({ type: 'success', title: 'Project saved', description: 'Your changes are stored in My Projects.' })
      navigate('/projects')
    } catch {
      toast.add({
        type: 'error',
        title: 'Could not save',
        description: 'Check your internet connection and try again.',
      })
    }
  }

  const handleSave = async () => {
    const hadProject = useRoomStore.getState().projectId !== null
    setSaving(true)
    try {
      const id = await saveToCloud()
      // the status bar now says "All changes saved"
      useRoomStore.getState().markSaved()
      toast.add({ type: 'success', title: 'Project saved', description: 'Your changes are stored in My Projects.' })
      // A design from a share link has just become a new project. Move to
      // its own address, so a page refresh opens it from the cloud. The flag
      // tells the editor the room is already loaded.
      if (!hadProject) navigate(`/editor/${id}`, { replace: true, state: { alreadyLoaded: true } })
    } catch {
      toast.add({
        type: 'error',
        title: 'Could not save',
        description: 'Check your internet connection and try again.',
      })
    }
    setSaving(false)
  }

  return (
    <header className="flex h-13 shrink-0 items-center justify-between border-b border-slate-700 bg-slate-900 gap-4 px-4 max-sm:gap-2 max-sm:px-1.5">
      {/* the three parts each take flex-1, which keeps the view switch in the exact centre */}
      <div className="flex flex-1 items-center gap-2">
        {/* The back button to My Projects: only an arrow, to keep the bar
            tidy. The arrow slides left on hover, and a small label below
            says where it goes (the same style as the sidebar's tooltips). */}
        <Link
          to="/projects"
          onClick={confirmLeave}
          aria-label="Back to My Projects"
          className="group relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-800 hover:text-white active:scale-90"
        >
          <Icon
            name="arrow"
            className="h-5 w-5 rotate-180 transition-transform duration-200 group-hover:-translate-x-1 motion-reduce:transition-none"
          />
          <span className="pointer-events-none absolute top-full left-0 z-30 mt-1.5 rounded-md bg-slate-950 px-2 py-1 text-xs whitespace-nowrap text-slate-200 opacity-0 shadow-lg ring-1 ring-slate-700 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
            Back to My Projects
          </span>
        </Link>

        {/* the logo is also a way back to My Projects */}
        <Link to="/projects" onClick={confirmLeave} title="Back to My Projects" className="flex shrink-0 items-center max-lg:hidden">
          <BrandLogo className="h-10" />
        </Link>

        <div className="hidden items-center gap-2 border-l border-slate-700 pl-4 text-sm xl:flex">
          {/* The name is an input that looks like plain text, so it can be
              renamed by clicking on it. field-sizing makes the box as wide as
              the name. */}
          <input
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            aria-label="Project name"
            title="Click to rename"
            className="max-w-56 min-w-8 rounded-md bg-transparent px-1.5 py-1 font-semibold text-white outline-none [field-sizing:content] hover:bg-slate-800 focus:bg-slate-800"
          />
          {/* a new room is called the same as its project: once is enough */}
          {roomName !== projectName && (
            <>
              <Icon name="chevronRight" className="h-3 w-3 text-slate-500" />
              <span className="max-w-40 truncate font-medium text-slate-400">{roomName}</span>
            </>
          )}
        </div>
      </div>

      <ViewToggle />

      <div className="flex flex-1 items-center justify-end gap-2 max-sm:gap-1">
        <span className="flex max-sm:hidden">
          <AnimatedThemeToggler />
        </span>
        <span className="mx-1.5 h-6 w-px bg-slate-700 max-md:hidden" />
        <div className="flex items-center gap-0.5 md:mr-1.5">
          <button type="button" title="Undo (Ctrl+Z)" onClick={undo} disabled={!canUndo} className={iconButton}>
            <Icon3D name="undo" className={arrowTurn.undo} />
          </button>
          <button type="button" title="Redo (Ctrl+Y)" onClick={redo} disabled={!canRedo} className={iconButton}>
            <Icon3D name="redo" className={arrowTurn.redo} />
          </button>
        </div>

        <ShareButton title="Copy a link to this design" onClick={copyLink} />
        <button
          type="button"
          title="Download a zip with the 2D plan, a 3D picture, an SVG and the design file"
          onClick={handleExport}
          disabled={exporting}
          className="flex items-center rounded-[0.7rem] border border-slate-700 bg-slate-800/50 px-3.5 py-[0.55rem] text-sm max-sm:px-2.5 font-semibold text-slate-100 transition hover:border-brand-500/50 hover:bg-slate-800 disabled:opacity-60"
        >
          <Icon name="download" className="h-5 w-5 sm:hidden" />
          <span className="max-sm:sr-only">{exporting ? 'Exporting…' : 'Export'}</span>
        </button>
        <SaveButton title="Save to your projects" onClick={handleSave} saving={saving} />
      </div>

      <LeaveDialog
        open={leaveOpen}
        name={projectName}
        onSave={saveAndLeave}
        onDiscard={() => navigate('/projects')}
        onClose={() => setLeaveOpen(false)}
      />
    </header>
  )
}

export default TopBar
