// A delete popup in the app's own style, instead of the browser's grey
// confirm box. Used on My Projects before deleting a project.
//
// The red button has to be held down (HoldButton), so a project is never
// deleted by one quick or accidental click.
//
//   open       shown or not (kept rendered so it can animate out)
//   title      the question, e.g. Delete "Demo 1"?
//   children   a line explaining what will happen
//   confirm    the label of the red button, e.g. "Delete"
//   holdLabel  what the red button says on hover, e.g. "Hold to delete"
//   onConfirm  runs the moment the button has been held long enough
//   onClose    closes the popup without doing anything

import { useRef } from 'react'
import Modal from '../ui/Modal.jsx'
import HoldButton from '../ui/HoldButton.jsx'
import Icon from '../Icon.jsx'

const ConfirmDialog = ({ open, title, children, confirm, holdLabel, onConfirm, onClose }) => {
  // Cancel gets the focus, so pressing Enter by mistake deletes nothing
  const cancelRef = useRef(null)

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
        <HoldButton label={confirm} holdLabel={holdLabel} onDone={onConfirm} />
      </div>
    </Modal>
  )
}

export default ConfirmDialog
