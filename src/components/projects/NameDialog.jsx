// The popup for a new project, and for renaming one.
//
// New project asks for:
//   - the project name and the room name, filled in already, so Create works
//     straight away; one click on a chip picks a common room name
//   - how to start: a blank plan, a ready-made room (data/roomShapes),
//     which then opens in the editor with its walls already drawn, or words:
//     the editor then opens with the box to describe the room
// Rename only asks for the project name.
//
//   open      shown or not (kept rendered so it can animate out)
//   rename    true for the rename popup
//   initialName  the current name, when renaming
//   onSubmit  gets { name, roomName, shape, describe } (shape is a roomShapes
//             entry or null); may be async, the button spins until it is done
//   onClose   closes the popup

import { useState } from 'react'
import Modal from '../ui/Modal.jsx'
import Icon from '../Icon.jsx'
import ShapeOutline from '../ShapeOutline.jsx'
import shapes from '../../data/roomShapes.jsx'

const ROOM_NAMES = ['Living Room', 'Bedroom', 'Kitchen', 'Office', 'Bathroom']

const chip = (on) =>
  'rounded-full border px-3 py-1 text-xs font-medium transition-colors ' +
  (on
    ? 'border-brand-500/60 bg-brand-500/15 text-brand-300'
    : 'border-slate-700 text-slate-400 hover:border-slate-600 hover:text-slate-100')

const tile = (on) =>
  'group flex flex-1 flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-xs transition duration-200 ' +
  (on
    ? 'border-brand-500/70 bg-brand-500/10 text-brand-300 shadow-[0_0_18px_rgba(224,156,51,0.18)]'
    : 'border-slate-700 text-slate-400 hover:-translate-y-0.5 hover:border-slate-600 hover:text-slate-100')

// The form itself. It is only mounted while the popup is open, so every
// opening starts with fresh values.
const NameForm = ({ rename, initialName, onSubmit, onClose }) => {
  const [name, setName] = useState(initialName || 'My New Home')
  const [roomName, setRoomName] = useState('Living Room')
  const [start, setStart] = useState('blank') // 'blank', 'words' or a room shape
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)

  const nameProblem = name.trim() ? '' : 'Give your project a name.'
  const roomProblem = rename || roomName.trim() ? '' : 'Give the room a name.'

  const send = async (event) => {
    event.preventDefault()
    setTried(true)
    if (nameProblem || roomProblem) return
    setBusy(true)
    await onSubmit({ name: name.trim(), roomName: roomName.trim(), shape: typeof start === 'object' ? start : null, describe: start === 'words' })
    setBusy(false)
  }

  return (
    <form onSubmit={send} noValidate className="mt-5 space-y-5">
      <div>
        <label htmlFor="project-name" className="modal-label">
          Project name
        </label>
        <input
          id="project-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          // the whole name is selected, so typing replaces it
          onFocus={(e) => e.target.select()}
          autoFocus
          aria-invalid={tried && Boolean(nameProblem)}
          className="modal-input"
        />
        {tried && nameProblem && <p className="modal-error">{nameProblem}</p>}
      </div>

      {!rename && (
        <>
          <div>
            <label htmlFor="room-name" className="modal-label">
              Room name
            </label>
            <input
              id="room-name"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              aria-invalid={tried && Boolean(roomProblem)}
              className="modal-input"
            />
            {tried && roomProblem && <p className="modal-error">{roomProblem}</p>}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {ROOM_NAMES.map((room) => (
                <button key={room} type="button" onClick={() => setRoomName(room)} className={chip(room === roomName)}>
                  {room}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="modal-label">Start with</p>
            <div className="flex gap-2.5" role="group" aria-label="Start with">
              <button
                type="button"
                aria-pressed={start === 'blank'}
                onClick={() => setStart('blank')}
                className={tile(start === 'blank')}
              >
                <span className="grid h-9 w-9 place-items-center rounded-lg border border-dashed border-current opacity-80">
                  <Icon name="plus" className="h-4 w-4" />
                </span>
                <span className="font-semibold">Blank</span>
                <span className="text-slate-500">Draw it</span>
              </button>
              {shapes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={start === item}
                  onClick={() => setStart(item)}
                  className={tile(start === item)}
                >
                  <ShapeOutline
                    corners={item.corners}
                    className="h-9 w-9 transition-transform duration-300 group-hover:scale-110"
                  />
                  <span className="font-semibold">{item.label}</span>
                  <span className="text-slate-500">{item.size}</span>
                </button>
              ))}
              <button type="button" aria-pressed={start === 'words'} onClick={() => setStart('words')} className={tile(start === 'words')}>
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-(image:--brass) text-ink">
                  <Icon name="chat" className="h-5 w-5" />
                </span>
                <span className="font-semibold">Words</span>
                <span className="text-slate-500">Describe it</span>
              </button>
            </div>
          </div>
        </>
      )}

      <div className="flex justify-end gap-2 pt-1">
        <button type="button" onClick={onClose} className="modal-button modal-button--ghost">
          Cancel
        </button>
        <button type="submit" disabled={busy} className="modal-button modal-button--primary">
          {busy && <span className="modal-spinner" aria-hidden="true" />}
          {busy ? (rename ? 'Saving' : 'Creating') : rename ? 'Save' : 'Create project'}
        </button>
      </div>
    </form>
  )
}

const NameDialog = ({ open, rename = false, initialName, onSubmit, onClose }) => {
  return (
    <Modal open={open} onClose={onClose} title={rename ? 'Rename project' : 'New project'}>
      <NameForm rename={rename} initialName={initialName} onSubmit={onSubmit} onClose={onClose} />
    </Modal>
  )
}

export default NameDialog
