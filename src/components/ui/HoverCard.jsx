// A small card that pops up next to an element, both when the mouse rests
// on it and when it is clicked or tapped.
//
// Based on the shadcn/ui Hover Card, Base UI version
// (https://ui.shadcn.com/docs/components/base/hover-card), with the same
// look. shadcn builds it on Base UI's PreviewCard, which only opens on hover.
// We also want a click to open it (touch screens have no hover), so this
// one is built on Base UI's Popover, whose trigger can open on hover too
// (openOnHover). Base UI handles the rest: closing on Escape or a click
// outside, keyboard focus, and placing the card on screen.
//
// Use it like this:
//   <HoverCard>
//     <HoverCardTrigger>something to point at</HoverCardTrigger>
//     <HoverCardContent>what the card shows</HoverCardContent>
//   </HoverCard>

import { Popover } from '@base-ui/react/popover'

// the root only holds the open state, it draws nothing
export const HoverCard = Popover.Root

// The element that opens the card. It is a button, so it can be clicked and
// reached with Tab. delay: how long the mouse must rest before it opens.
export const HoverCardTrigger = ({ className = '', ...props }) => (
  <Popover.Trigger
    openOnHover
    delay={200}
    closeDelay={150}
    className={'cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ' + className}
    {...props}
  />
)

// The card. Like the Select list it is drawn at the end of the page (the
// portal), outside the page's "themed" element, so it carries that class
// itself to follow the light theme (see index.css).
export const HoverCardContent = ({ className = '', side = 'bottom', align = 'end', children, ...props }) => (
  <Popover.Portal>
    <Popover.Positioner side={side} align={align} sideOffset={8} className="themed z-50">
      <Popover.Popup
        className={
          'w-64 origin-(--transform-origin) rounded-lg border border-slate-700 bg-slate-900 p-4 text-sm text-slate-200 shadow-xl transition-[opacity,scale] duration-100 outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 ' +
          className
        }
        {...props}
      >
        {children}
      </Popover.Popup>
    </Popover.Positioner>
  </Popover.Portal>
)
