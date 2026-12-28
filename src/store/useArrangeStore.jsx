// "Arrange" in the editor: the planner of the Room Designer at work in the
// room that is open. It has a conversation of its own. In an empty plan it
// also draws the room, from words like "a bedroom of 12 by 14 feet".
//
// The room itself stays in useRoomStore. It is read from there before the
// planner does something, if it was changed since the last time, and what the
// planner makes of it is written back in one step, so Undo in the top bar
// works for it like for any other change.

import { createDesigner, shown } from './useDesignerStore.jsx'
import { getDesign } from './roomFile.jsx'
import useEditorStore from './useEditorStore.jsx'
import useRoomStore from './useRoomStore.jsx'

const nothing = {
  before: null, // the room as the planner found it: { design, parts }
  mine: null, // and as it left it: { walls, openings, furniture }
}

const useArrangeStore = createDesigner()
useArrangeStore.setState(nothing)

const { getState: now, setState: set } = useArrangeStore
const loadPlanner = () => import('../planner/talk.jsx')
const theRoom = () => useRoomStore.getState()
export const isEmptyPlan = ({ walls, furniture }) => !walls.length && !furniture.length

// What the editor shows at the moment: 'mine', 'before', or null when the
// room has been changed since. The room store never edits an array in place,
// so the same array means the same furniture.
const isSame = (parts, room) => ['walls', 'openings', 'furniture'].every((name) => parts?.[name] === room[name])
export const whatStands = ({ before, mine }, room) => (isSame(mine, room) ? 'mine' : isSame(before?.parts, room) ? 'before' : null)

// Another design was opened: the conversation was about the room before it
useRoomStore.subscribe((room, last) => {
  if (room.opened === last.opened) return
  now().clear()
  set(nothing)
})

const read = (planner) => {
  const design = getDesign()
  const isNew = isEmptyPlan(design)
  const session = isNew ? planner.newSession() : planner.fromDesign(design, useEditorStore.getState().selectedId)
  if (!session) return null
  const { walls, openings, furniture, wallColor, floorColor, floorStyle } = design
  // looking once more at its own work, the room from before that is still "Before"
  const before = whatStands(now(), theRoom()) === 'mine' ? now().before : { design: isNew ? null : planner.toDesign(session), parts: { walls, openings, furniture, wallColor, floorColor, floorStyle } }
  set({ ...shown(planner, session), before, past: [] })
  return session
}

// instead: this takes the place of a layout somebody only looked at, so Undo
// goes back to before both
const write = (planner, last, instead = false) => {
  const { session } = now()
  const { walls, openings, furniture, roomName, wallColor, floorColor, floorStyle } = planner.toDesign(session)
  // the walls of a room somebody drew are not touched (session.fixed)
  const changes = session.fixed ? { furniture: planner.furnitureWith(session) } : { walls, openings, furniture, roomName }
  // colours only if they were talked about; the user may have changed them
  if (session.wallColor !== last.wallColor) changes.wallColor = wallColor
  if (session.floor !== last.floor) Object.assign(changes, { floorColor, floorStyle })
  const old = theRoom().walls
  theRoom().setArranged(changes, instead)
  const room = theRoom()
  set({ mine: { walls: room.walls, openings: room.openings, furniture: room.furniture } })

  const { selectedId, setSelectedId, requestFit } = useEditorStore.getState()
  if (room.walls !== old) requestFit()
  // a selected piece may be gone
  if (selectedId && !room.furniture.some((piece) => piece.id === selectedId)) setSelectedId(null)
}

const noRoom = { title: 'I need a room with walls all around. Draw the walls until they meet, then ask me again.', points: [], notes: [], problems: [], chips: [] }

// Looks for the best places for everything that is in the room
export const arrangeRoom = async () => {
  if (now().busy) return
  set({ busy: 'plan' })
  try {
    const planner = await loadPlanner()
    const session = read(planner)
    if (!session) return now().add({ who: 'planner', reply: noRoom })
    const { session: next, reply } = await planner.rearrange(session)
    set(shown(planner, next))
    now().add({ who: 'planner', reply })
    if (next !== session) write(planner, session)
  } finally {
    set({ busy: null })
  }
}

// The panel was opened. That is asking for it, unless there is nothing to
// arrange or the planner has already seen this room.
export const openArrange = () => {
  if (!isEmptyPlan(theRoom()) && (!now().messages.length || !whatStands(now(), theRoom()))) arrangeRoom()
}

// Words about the room: "add a desk near the window"
export const sayToRoom = async (text) => {
  if (now().busy) return
  const planner = await loadPlanner()
  if (whatStands(now(), theRoom()) !== 'mine' && !read(planner)) return now().add({ who: 'planner', reply: noRoom })
  const { session } = now()
  await now().send(text)
  if (now().session !== session && now().design) write(planner, session)
}

// Another one of the layouts, or the room as it was before
export const pickLayout = async (n) => {
  if (now().busy) return
  const planner = await loadPlanner()
  await now().pick(n)
  const { past } = theRoom()
  const { before, session } = now()
  write(planner, session, whatStands(now(), theRoom()) === 'mine' || past.at(-1)?.furniture === before.parts.furniture)
}
export const backToBefore = () => theRoom().setArranged(now().before.parts, true)

export default useArrangeStore
