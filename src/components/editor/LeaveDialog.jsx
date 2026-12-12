// The "Save changes?" popup, shown when the editor is left for My Projects
// (the back arrow or the logo) while the project has unsaved changes. It is
// in the app's own style, instead of the browser's grey confirm box, and it
// offers to save first, like Word does when a document is closed.
//
//   open        shown or not (kept rendered so it can animate out)
//   name        the project's name, for the question
//   onSave      async; saves and leaves. The button spins until it is done.
//   onDiscard   leaves without saving
//   onClose     stays in the editor (Cancel, Esc or a click outside)

import { useRef, useState } from 'react'
import Modal from '../ui/Modal.jsx'
import Icon from '../Icon.jsx'

const LeaveDialog = ({ open, name, onSave, onDiscard, onClose }) => {
  const [saving, setSaving] = useState(false)
  // Save & leave gets the focus, so Enter keeps the work
  const saveRef = useRef(null)

  const save = async () => {
    setSaving(true)
    await onSave()
    setSaving(false)
  }

  return (
    <Modal open={open} onClose={onClose} title={`Save changes to "${name}"?`} initialFocus={saveRef}>
      <div className="mt-3 flex gap-3 text-sm text-slate-400">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-500/15 text-amber-400">
          <Icon name="alert" className="h-4 w-4" />
        </span>
        <p className="pt-2">You have changes that aren't saved yet. If you leave now, they will be lost.</p>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={saving} className="modal-button modal-button--ghost">
          Cancel
        </button>
        <button type="button" onClick={onDiscard} disabled={saving} className="modal-button modal-button--ghost">
          Don't save
        </button>
        <button
          ref={saveRef}
          type="button"
          onClick={save}
          disabled={saving}
          className="modal-button modal-button--primary"
        >
          {saving && <span className="modal-spinner" aria-hidden="true" />}
          {saving ? 'Saving…' : 'Save & leave'}
        </button>
      </div>
    </Modal>
  )
}

export default LeaveDialog
