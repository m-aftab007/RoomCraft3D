// The popup that asks for a name: for a new project (project and room name)
// and for renaming one (project name only).
//
// Like the login form, the fields keep their own text and are read once,
// when the form is sent. onSubmit may be async; the button is disabled
// while it runs, so a slow connection cannot create the project twice.

import { useState } from 'react'

const label = 'block text-sm text-slate-300'
const input =
  'mt-1.5 w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none placeholder:text-slate-600 focus:border-blue-500'

const NameDialog = ({ title, button, withRoom = false, initialName = '', onSubmit, onClose }) => {
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const form = new FormData(e.target)
    setBusy(true)
    await onSubmit({
      name: form.get('name').trim(),
      roomName: withRoom ? form.get('roomName').trim() : undefined,
    })
    setBusy(false)
  }

  return (
    // the dark backdrop covers the page; clicking it closes the popup
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-6"
    >
      {/* stopPropagation: a click inside the popup must not reach the backdrop */}
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-lg border border-slate-700 bg-slate-900 p-6 shadow-2xl"
      >
        <h2 className="text-lg font-semibold text-white">{title}</h2>

        <label className={`${label} mt-5`}>
          Project name
          <input
            name="name"
            required
            autoFocus
            defaultValue={initialName}
            placeholder="My New Home"
            className={input}
          />
        </label>

        {withRoom && (
          <label className={`${label} mt-4`}>
            Room name
            <input name="roomName" required placeholder="Living Room" className={input} />
          </label>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded px-4 py-2 text-sm text-slate-300 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded bg-blue-500 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-400 disabled:opacity-50"
          >
            {busy ? 'Please wait...' : button}
          </button>
        </div>
      </form>
    </div>
  )
}

export default NameDialog
