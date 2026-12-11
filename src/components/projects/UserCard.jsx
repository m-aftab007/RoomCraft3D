// The user's avatar, with a card that opens when the avatar is pointed at or
// clicked. The card shows what the small avatar leaves out: the full email
// address, and on My Projects how many projects there are.
//
// Used in the My Projects header and at the bottom of the editor sidebar.
//   projectCount  leave it out where the projects are not loaded (the editor)
//   side, align   where the card opens; the sidebar opens it to the right
//   showName      also writes the user's name next to the avatar (the email
//                 stays in the card, so it is not on screen all the time)
//   onLogOut      adds a Log out button to the card (My Projects)

import Icon from '../Icon.jsx'
import UserAvatar from '../UserAvatar.jsx'
import userName from '../../lib/userName.jsx'
import { HoverCard, HoverCardTrigger, HoverCardContent } from '../ui/HoverCard.jsx'

const UserCard = ({ user, projectCount, side, align, showName = false, onLogOut }) => {
  const email = user?.email || ''
  const name = userName(user)

  return (
    <HoverCard>
      <HoverCardTrigger className={showName ? 'flex w-full min-w-0 items-center gap-3 rounded-md text-left' : ''}>
        <UserAvatar email={email} />
        {/* truncate cuts a long name off with "..." to fit the sidebar */}
        {showName && <span className="truncate text-sm font-medium text-slate-200">{name}</span>}
      </HoverCardTrigger>

      <HoverCardContent side={side} align={align}>
        <div className="flex items-center gap-3">
          <UserAvatar email={email} className="h-14 w-14" />
          <div className="min-w-0">
            <p className="text-xs text-slate-500">Signed in as</p>
            {/* break-all lets a long address wrap instead of leaving the card */}
            <p className="font-medium break-all text-white">{email}</p>
          </div>
        </div>
        {projectCount !== undefined && (
          <p className="mt-3 border-t border-slate-800 pt-3 text-xs text-slate-400">
            {projectCount === 1 ? '1 project' : `${projectCount} projects`}
          </p>
        )}
        {onLogOut && (
          <button
            type="button"
            onClick={onLogOut}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 py-2 text-sm font-medium text-slate-300 transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
          >
            <Icon name="logOut" className="h-4 w-4" />
            Log out
          </button>
        )}
      </HoverCardContent>
    </HoverCard>
  )
}

export default UserCard
