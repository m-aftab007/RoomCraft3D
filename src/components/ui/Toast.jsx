// Toasts: short messages that slide in at the bottom right corner, like
// "Link copied to clipboard", and leave by themselves after a few seconds.
//
// Based on the shadcn/ui Toast, Base UI version
// (https://ui.shadcn.com/docs/components/base/toast), built on Base UI's
// Toast. Base UI keeps the list of toasts, removes each one after its time
// is up, pauses that while the mouse is over them, lets them be swiped
// away, and reads them out to screen readers. Changes from shadcn: plain
// JSX, our slate colours and <Icon>, and no action button (not needed yet).
//
// How to use it:
//   1. <Toaster> is placed once, around the pages in App.jsx.
//   2. Anywhere in the app, call add on the manager in lib/toast.jsx:
//      toast.add({ title: 'Saved', type: 'success' })

import { Toast as ToastPrimitive } from '@base-ui/react/toast'
import Icon from '../Icon.jsx'
import toast from '../../lib/toast.jsx'

const icons = {
  success: <Icon name="checkCircle" className="h-5 w-5 text-emerald-400" />,
  error: <Icon name="alert" className="h-5 w-5 text-red-400" />,
  // a spinning ring while something is being prepared (toast.promise)
  loading: <span className="block h-5 w-5 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />,
}

// The stacking animation, from shadcn. Base UI gives every toast CSS
// variables: --toast-index (0 for the newest), its height, and how far it is
// being swiped. With them, older toasts sit a little higher and smaller
// behind the newest one, and all of them spread out when the mouse is over
// the stack (data-expanded). New toasts slide up from below
// (data-starting-style), and leave downwards or in the swiped direction.
const stack = [
  '[--gap:0.75rem] [--peek:0.75rem] [--height:var(--toast-frontmost-height,var(--toast-height))]',
  '[--scale:calc(max(0,1-(var(--toast-index)*0.1)))] [--shrink:calc(1-var(--scale))]',
  '[--offset-y:calc(var(--toast-offset-y)*-1+calc(var(--toast-index)*var(--gap)*-1)+var(--toast-swipe-movement-y))]',
  'h-(--height) z-[calc(1000-var(--toast-index))]',
  '[transform:translateX(var(--toast-swipe-movement-x))_translateY(calc(var(--toast-swipe-movement-y)-(var(--toast-index)*var(--peek))-(var(--shrink)*var(--height))))_scale(var(--scale))]',
  '[transition:transform_500ms_cubic-bezier(0.22,1,0.36,1),opacity_500ms,height_150ms]',
  // an invisible strip under each toast, so the stack stays open while the mouse crosses the gaps
  "after:absolute after:top-full after:left-0 after:h-[calc(var(--gap)+1px)] after:w-full after:content-['']",
  'data-expanded:h-(--toast-height) data-expanded:[transform:translateX(var(--toast-swipe-movement-x))_translateY(var(--offset-y))]',
  'data-limited:opacity-0 data-starting-style:[transform:translateY(150%)]',
  '[&[data-ending-style]:not([data-limited]):not([data-swipe-direction])]:[transform:translateY(150%)]',
  'data-ending-style:data-[swipe-direction=down]:[transform:translateY(calc(var(--toast-swipe-movement-y)+150%))]',
  'data-ending-style:data-[swipe-direction=right]:[transform:translateX(calc(var(--toast-swipe-movement-x)+150%))_translateY(var(--offset-y))]',
].join(' ')

// draws every toast that is in the manager right now
const ToastList = () => {
  const { toasts } = ToastPrimitive.useToastManager()

  return toasts.map((item) => (
    <ToastPrimitive.Root
      key={item.id}
      toast={item}
      // swiping right or down closes a toast
      swipeDirection={['right', 'down']}
      className={
        'pointer-events-auto absolute right-0 bottom-0 w-full origin-bottom rounded-xl border border-slate-700 bg-slate-900 text-slate-200 shadow-xl outline-none select-none ' +
        stack
      }
    >
      {/* data-behind is set on toasts behind the newest one; their text is hidden until the stack spreads out */}
      <ToastPrimitive.Content className="flex h-full items-center gap-3 overflow-hidden p-4 transition-opacity duration-250 data-behind:opacity-0 data-expanded:opacity-100">
        {icons[item.type]}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <ToastPrimitive.Title className="text-sm font-medium text-white" />
          <ToastPrimitive.Description className="text-sm text-slate-400" />
        </div>
        <ToastPrimitive.Close
          aria-label="Close"
          className="shrink-0 rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-white"
        >
          <Icon name="close" className="h-4 w-4" />
        </ToastPrimitive.Close>
      </ToastPrimitive.Content>
    </ToastPrimitive.Root>
  ))
}

// Placed once around the app. The viewport is the corner the toasts stack
// in. Like the other pop-ups it is drawn outside the pages, so it carries
// the "themed" class to follow the light theme (see index.css).
const Toaster = ({ children }) => (
  <ToastPrimitive.Provider toastManager={toast}>
    {children}
    <ToastPrimitive.Portal>
      <ToastPrimitive.Viewport className="themed pointer-events-none fixed inset-x-4 bottom-4 z-50 mx-auto max-w-sm outline-none sm:right-4 sm:left-auto sm:mx-0 sm:w-full">
        <ToastList />
      </ToastPrimitive.Viewport>
    </ToastPrimitive.Portal>
  </ToastPrimitive.Provider>
)

export default Toaster
