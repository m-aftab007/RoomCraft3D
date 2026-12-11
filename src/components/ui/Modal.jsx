// A popup over the page, built on the Dialog from Base UI (@base-ui/react),
// with the same look and entrance as the log in popup. Base UI does the
// dialog work: it keeps Tab inside the popup, closes it on Esc or a click
// outside, stops the page behind from scrolling, and puts the focus back on
// the button that opened it.
//
//   open      shown or not; keep the Modal rendered and switch this, so the
//             closing animation can play
//   onClose   called on Esc, a click outside or the x
//   title     the heading, which also names the popup for screen readers
//   children  what goes inside
//   initialFocus  optional ref of what gets the focus on opening; by
//             default Base UI picks the first field or button
//   wide      a wider card, for a video
// The looks are in Modal.css.

import { Dialog } from '@base-ui/react/dialog'
import Icon from '../Icon.jsx'
import './Modal.css'

const Modal = ({ open, onClose, title, initialFocus, wide, children }) => {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="modal-backdrop" />
        {/* the portal is outside the page's "themed" element, so the popup
            carries that class itself to follow the theme (see index.css) */}
        <Dialog.Popup className={'themed modal-card' + (wide ? ' modal-card--wide' : '')} initialFocus={initialFocus}>
          <Dialog.Close className="modal-close" aria-label="Close">
            <Icon name="close" className="h-4 w-4" />
          </Dialog.Close>
          <Dialog.Title className="modal-title">{title}</Dialog.Title>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default Modal
