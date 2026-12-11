// A yes-or-no popup in the app's own style, instead of the browser's grey
// confirm box. Used on My Projects before deleting a project.
//
//   open       shown or not (kept rendered so it can animate out)
//   title      the question, e.g. Delete "Demo 1"?
//   children   a line explaining what will happen
//   confirm    the label of the red button
//   onConfirm  may be async; the button spins until it is done
//   onClose    closes the popup without doing anything

import { useRef, useState } from 'react'
import Modal from '../ui/Modal.jsx'
import Icon from '../Icon.jsx'

const ConfirmDialog = ({ open, title, children, confirm, onConfirm, onClose }) => {
  const [busy, setBusy] = useState(false)
  // Cancel gets the focus, so pressing Enter by mistake deletes nothing
  const cancelRef = useRef(null)

  const yes = async () => {
    setBusy(true)
    await onConfirm()
    setBusy(false)
  }

  return (
    <Modal open={open} onClose={onClose} title={title} initialFocus={cancelRef}>
      <div className="mt-3 flex gap-3 text-sm text-slate-400">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-red-500/15 text-red-400">
          <Icon name="trash" className="h-4 w-4" />
        </span>
        <p className="pt-2">{children}</p>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button ref={cancelRef} type="button" onClick={onClose} className="modal-button modal-button--ghost">
          Cancel
        </button>
        <button type="button" onClick={yes} disabled={busy} className="modal-button modal-button--danger">
          {busy && <span className="modal-spinner" aria-hidden="true" />}
          {confirm}
        </button>
      </div>
    </Modal>
  )
}

export default ConfirmDialog
