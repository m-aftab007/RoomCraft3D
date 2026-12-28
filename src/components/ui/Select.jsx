// A styled dropdown list, built on the Select from Base UI (@base-ui/react).
//
// Based on the shadcn/ui Select, Base UI version
// (https://ui.shadcn.com/docs/components/base/select). Base UI does the hard
// parts: opening and closing, keyboard use (arrows, Enter, typing a letter
// to jump), screen reader labels, and placing the list on screen. This file
// only gives each part its look. Changes from shadcn: plain JSX instead of
// TypeScript, our slate colours instead of shadcn's theme variables, our own
// <Icon> instead of lucide-react, and no scroll arrows.
//
// Use it like this:
//   <Select value={value} onValueChange={setValue}>
//     <SelectTrigger><SelectValue /></SelectTrigger>
//     <SelectContent>
//       <SelectItem value="a">First</SelectItem>
//     </SelectContent>
//   </Select>

import { Select as SelectPrimitive } from '@base-ui/react/select'
import Icon from '../Icon.jsx'

// the root only holds the value and the open state, it draws nothing
const Select = SelectPrimitive.Root

// the text of the chosen item, shown inside the trigger
const SelectValue = ({ className = '', ...props }) => (
  <SelectPrimitive.Value className={'flex-1 truncate text-left ' + className} {...props} />
)

// the button that opens the list
const SelectTrigger = ({ className = '', children, ...props }) => (
  <SelectPrimitive.Trigger
    className={
      'flex h-9 w-full items-center justify-between gap-2 rounded-md border border-slate-700 bg-slate-950 px-2.5 text-sm text-slate-200 outline-none hover:border-slate-500 focus-visible:border-brand-500 focus-visible:ring-2 focus-visible:ring-brand-500/40 ' +
      className
    }
    {...props}
  >
    {children}
    <SelectPrimitive.Icon>
      <Icon name="chevronDown" className="h-4 w-4 text-slate-500" />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
)

// The open list. The portal draws it at the end of the page, so no
// overflow: hidden of the sidebar can cut it off. Because of that it sits
// outside the editor's "themed" element, so it carries that class itself to
// follow the light theme (see index.css).
//
// data-starting-style and data-ending-style are set by Base UI for the first
// and last frame, which turns the transition into a fade and zoom in and out.
const SelectContent = ({ className = '', children, ...props }) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Positioner sideOffset={4} className="themed z-50 outline-none">
      <SelectPrimitive.Popup
        className={
          'max-h-(--available-height) w-(--anchor-width) min-w-36 origin-(--transform-origin) overflow-y-auto rounded-md border border-slate-700 bg-slate-900 p-1 text-slate-200 shadow-xl transition-[opacity,scale] duration-100 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 ' +
          className
        }
        {...props}
      >
        <SelectPrimitive.List>{children}</SelectPrimitive.List>
      </SelectPrimitive.Popup>
    </SelectPrimitive.Positioner>
  </SelectPrimitive.Portal>
)

// One choice in the list. data-highlighted is set by Base UI on the item
// under the mouse or keyboard focus. The tick marks the chosen one.
const SelectItem = ({ className = '', children, ...props }) => (
  <SelectPrimitive.Item
    className={
      'relative flex cursor-default items-center rounded-sm py-1.5 pr-8 pl-2 text-sm outline-none select-none data-highlighted:bg-slate-800 data-highlighted:text-white ' +
      className
    }
    {...props}
  >
    <SelectPrimitive.ItemText className="flex-1 whitespace-nowrap">{children}</SelectPrimitive.ItemText>
    <SelectPrimitive.ItemIndicator className="absolute right-2 flex items-center text-brand-300">
      <Icon name="check" className="h-4 w-4" />
    </SelectPrimitive.ItemIndicator>
  </SelectPrimitive.Item>
)

export { Select, SelectTrigger, SelectValue, SelectContent, SelectItem }
