// The shared room model.
//
// This store is the single source of truth for the design itself: everything
// that is saved or sent in a share link lives here. The 2D canvas and the 3D
// scene both read from it and write to it, which is how the two views stay
// in sync without talking to each other directly.
//
// All sizes are in metres, not pixels. The canvas converts to pixels only
// when it draws, and Three.js also works in metres, so the same numbers can
// be used by both views.
//
//   wall:      { id, start: { x, y }, end: { x, y } }
//   opening:   { id, type: 'door' or 'window', wallId, offset, width, side, closed }
//              offset is the distance from the wall's start to the middle of
//              the opening. Storing it this way keeps a door attached to its
//              wall instead of floating at its own x and y.
//   furniture: { id, itemId, name, width, depth, height, model, turn, lift, recipe, colors, x, y, rotation }
//              x and y are the centre of the piece, rotation is in degrees.
//              height, model, turn and lift are only used by the 3D view.
//              recipe is how the furniture maker builds it (maker/recipe.jsx);
//              colors are new colours for the parts of a model file.

import { create } from 'zustand'
import { samePoint } from '../canvas/geometry.jsx'
import { spotBeside } from '../canvas/clearance.jsx'
import { wallBands } from '../canvas/wallSides.jsx'
import { wallsOf } from '../data/roomShapes.jsx'
import { floorStyleOf } from '../data/finishes.jsx'
import olderPieces from '../data/olderPieces.jsx'

// A new piece from a catalogue item, a made model or an imported one. Name
// and size are copied into it, so a saved room still opens if the catalogue
// changes later.
export const pieceFrom = (item, x, y, rotation = 0) => ({
  id: crypto.randomUUID(),
  itemId: item.kind || item.id, // My Models have an id of their own
  name: item.name,
  width: item.width,
  depth: item.depth,
  height: item.height,
  model: item.model,
  turn: item.turn,
  lift: item.lift,
  recipe: item.recipe,
  colors: item.colors,
  x,
  y,
  rotation,
})

// Sliders and colour pickers send many changes for one movement of the hand.
// Changes to the same piece that follow each other this quickly are undone
// together, in one step.
const BURST = 900 // ms
let lastChange = { id: null, time: 0 } // any other change ends the burst, see remember

// the part of the state that undo and redo put back
const snapshot = (state) => ({
  walls: state.walls,
  openings: state.openings,
  furniture: state.furniture,
})

// the same parts of the state as a step of the history holds, as they are now
const sameParts = (state, step) => Object.fromEntries(Object.keys(step).map((key) => [key, state[key]]))

// Called at the start of every change: it stores how the room looked before.
// The arrays are never edited in place (we always build new ones), so a
// snapshot is only three references and costs almost nothing.
const remember = (state) => {
  lastChange = { id: null, time: 0 }
  return { past: [...state.past, snapshot(state)], future: [] }
}

// The parts of the design as they were last saved (or opened). The status
// bar compares them with the current ones to say "Unsaved changes". The
// store never edits an array in place, so comparing references is enough,
// and undoing back to the saved state counts as saved again.
const savedParts = (state) => ({
  projectName: state.projectName,
  wallColor: state.wallColor,
  floorColor: state.floorColor,
  floorStyle: state.floorStyle,
  walls: state.walls,
  openings: state.openings,
  furniture: state.furniture,
})

export const hasUnsavedChanges = (state) =>
  Object.entries(savedParts(state)).some(([key, value]) => state.saved[key] !== value)

// paint and floor colours a new design starts with
export const DEFAULT_WALL_COLOR = '#e7e0d6'
export const DEFAULT_FLOOR_COLOR = '#b98b5e'
export const DEFAULT_FLOOR_STYLE = 'boards' // see data/finishes

const useRoomStore = create((set) => ({
  // The id of this design's row in the Supabase projects table, or null for
  // a design that is not in the cloud yet (one opened from a share link).
  // Save uses it to know whether to update a row or create a new one.
  projectId: null,
  projectName: 'Untitled Project',
  roomName: 'My Room',
  wallColor: DEFAULT_WALL_COLOR,
  floorColor: DEFAULT_FLOOR_COLOR,
  floorStyle: DEFAULT_FLOOR_STYLE,
  walls: [],
  openings: [],
  furniture: [],

  // counts the designs that were opened, so others can tell that this is
  // another room now (useArrangeStore.jsx)
  opened: 0,

  // undo history, not part of the design and never saved with it
  past: [],
  future: [],
  saved: {}, // see savedParts

  setProjectName: (name) => set({ projectName: name }),
  setProjectId: (projectId) => set({ projectId }),

  // Colours are not part of undo. A colour picker sends a new colour for
  // every small mouse movement, and undo would have to step through all of them.
  setWallColor: (color) => set({ wallColor: color }),
  // a floor is a colour and a finish; either can be changed on its own
  setFloor: (floor) => set((state) => ({ floorColor: floor.color ?? state.floorColor, floorStyle: floor.style ?? state.floorStyle })),

  // Replaces the room with a saved one. The || fallbacks are there because
  // the data comes from outside (the cloud or a link) and may be incomplete;
  // a brand-new project's design is just {}.
  loadDesign: (design, projectId = null) =>
    set(({ opened }) => {
      const room = {
        opened: opened + 1,
        projectId,
        projectName: design.projectName || 'Untitled Project',
        roomName: design.roomName || 'My Room',
        wallColor: design.wallColor || DEFAULT_WALL_COLOR,
        floorColor: design.floorColor || DEFAULT_FLOOR_COLOR,
        floorStyle: floorStyleOf(design),
        walls: design.walls || [],
        openings: design.openings || [],
        furniture: olderPieces(design.furniture || []),
        past: [],
        future: [],
      }
      // a design from a share link is not in the cloud yet, so it starts unsaved
      return { ...room, saved: projectId ? savedParts(room) : {} }
    }),

  // after a successful save: what is in the store now is what is saved
  markSaved: () => set((state) => ({ saved: savedParts(state) })),

  // Adds a ready-made room: one wall from each corner to the next, and from
  // the last corner back to the first (the quick start in StartCard.jsx).
  addShape: (corners) =>
    set((state) => ({
      ...remember(state),
      walls: [...state.walls, ...wallsOf(corners)],
    })),

  addWall: (start, end) =>
    set((state) => ({
      ...remember(state),
      walls: [...state.walls, { id: crypto.randomUUID(), start, end }],
    })),

  addOpening: (opening) =>
    set((state) => ({
      ...remember(state),
      openings: [...state.openings, { id: crypto.randomUUID(), ...opening }],
    })),

  // puts a new piece in the room and returns its id
  addFurniture: (item, x, y, rotation) => {
    const piece = pieceFrom(item, x, y, rotation)
    set((state) => ({ ...remember(state), furniture: [...state.furniture, piece] }))
    return piece.id
  },

  // Gives a piece another size, look, recipe or name. The back of a piece
  // stays where it is, because that is usually the side at the wall: a
  // deeper sofa grows into the room.
  changeFurniture: (id, changes) => {
    const now = Date.now()
    const again = lastChange.id === id && now - lastChange.time < BURST
    set((state) => ({
      ...(again ? {} : remember(state)),
      furniture: state.furniture.map((piece) => {
        if (piece.id !== id) return piece
        const angle = (piece.rotation * Math.PI) / 180
        const grow = 'x' in changes ? 0 : ((changes.depth ?? piece.depth) - piece.depth) / 2
        return { ...piece, x: piece.x - Math.sin(angle) * grow, y: piece.y + Math.cos(angle) * grow, ...changes }
      }),
    }))
    lastChange = { id, time: now }
  },

  // a second piece like this one, on a free side of it. Returns its id.
  duplicateFurniture: (id) => {
    const { furniture, walls } = useRoomStore.getState()
    const piece = furniture.find((p) => p.id === id)
    const copy = { ...piece, id: crypto.randomUUID(), ...spotBeside(piece, wallBands(walls), furniture) }
    set((state) => ({ ...remember(state), furniture: [...state.furniture, copy] }))
    return copy.id
  },

  // Furniture, wall and floor colours at once, for a room that the planner
  // arranged (useArrangeStore.jsx). instead: true when this takes the place of
  // what the planner did a moment ago, so Undo goes back to before both.
  setArranged: (changes, instead = false) =>
    set((state) => {
      const { wallColor, floorColor, floorStyle } = state
      const { past, future } = remember(state)
      const step = { ...past.pop(), wallColor, floorColor, floorStyle } // here the colours are undone too
      return { ...(instead ? {} : { past: [...past, step], future }), ...changes }
    }),

  // Dragging calls the move actions below many times a second. If each call
  // was remembered, one drag would fill the undo history. So moving does not
  // remember, and the canvas calls checkpoint() once when a drag begins.
  checkpoint: () => set((state) => remember(state)),

  // Moves a wall corner. Every wall that starts or ends at `from` gets the
  // new point, so walls that share a corner stay joined.
  moveCorner: (from, to) =>
    set((state) => ({
      walls: state.walls.map((wall) => ({
        ...wall,
        start: samePoint(wall.start, from) ? to : wall.start,
        end: samePoint(wall.end, from) ? to : wall.end,
      })),
    })),

  // Gives a wall a new length by moving its end corner along the wall. The
  // corner stays shared with the next wall. When that next wall turns off
  // at an angle, the whole of it moves over instead of only its end, so a
  // rectangular room stays rectangular: making the top wall of a 12 x 10 ft
  // room 13 ft also makes the bottom wall 13 ft, and the side walls keep
  // their 10 ft. Doors and windows are kept on their walls.
  setWallLength: (id, length) =>
    set((state) => {
      const wall = state.walls.find((w) => w.id === id)
      if (!wall || length < 0.1) return {}
      const old = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y)
      if (old === 0) return {}
      const shift = { x: ((wall.end.x - wall.start.x) / old) * (length - old), y: ((wall.end.y - wall.start.y) / old) * (length - old) }
      const moved = (p) => ({ x: p.x + shift.x, y: p.y + shift.y })

      // the corners that move: the end, and the far end of a next wall that turns off
      const next = state.walls.filter((w) => w.id !== id && (samePoint(w.start, wall.end) || samePoint(w.end, wall.end)))
      const corners = [wall.end]
      if (next.length === 1) {
        const far = samePoint(next[0].start, wall.end) ? next[0].end : next[0].start
        const nx = far.x - wall.end.x
        const ny = far.y - wall.end.y
        // parallel to the wall (it just carries on) means only the end moves
        const across = Math.abs(nx * shift.y - ny * shift.x) > 1e-9
        if (across && !samePoint(far, wall.start)) corners.push(far)
      }
      const moves = (p) => corners.some((c) => samePoint(c, p))
      const walls = state.walls.map((w) => ({
        ...w,
        start: moves(w.start) ? moved(w.start) : w.start,
        end: moves(w.end) ? moved(w.end) : w.end,
      }))

      // a door or window on a wall that got shorter is pulled back onto it
      const lengthOf = (w) => Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y)
      const openings = state.openings.map((o) => {
        const w = walls.find((x) => x.id === o.wallId)
        if (!w) return o
        const offset = Math.min(Math.max(o.offset, o.width / 2), Math.max(o.width / 2, lengthOf(w) - o.width / 2))
        return offset === o.offset ? o : { ...o, offset }
      })
      return { ...remember(state), walls, openings }
    }),

  // slides a door or window to a new place on its wall
  moveOpening: (id, offset) =>
    set((state) => ({
      openings: state.openings.map((o) => (o.id === id ? { ...o, offset } : o)),
    })),

  moveFurniture: (id, x, y) =>
    set((state) => ({
      furniture: state.furniture.map((piece) => (piece.id === id ? { ...piece, x, y } : piece)),
    })),

  // a door or window made wider or narrower (see resizedOpening in geometry)
  resizeOpening: (id, offset, width) =>
    set((state) => ({
      ...remember(state),
      openings: state.openings.map((o) => (o.id === id ? { ...o, offset, width } : o)),
    })),

  // opens a door that is closed, and closes one that is open
  toggleDoor: (id) =>
    set((state) => ({
      ...remember(state),
      openings: state.openings.map((o) => (o.id === id ? { ...o, closed: !o.closed } : o)),
    })),

  // turns a piece a quarter turn
  rotateFurniture: (id) =>
    set((state) => ({
      ...remember(state),
      furniture: state.furniture.map((piece) =>
        piece.id === id ? { ...piece, rotation: (piece.rotation + 90) % 360 } : piece
      ),
    })),

  // Removes a wall, opening or piece of furniture by id. When a wall goes,
  // the doors and windows on it go too (the o.wallId check).
  remove: (id) =>
    set((state) => ({
      ...remember(state),
      walls: state.walls.filter((wall) => wall.id !== id),
      openings: state.openings.filter((o) => o.id !== id && o.wallId !== id),
      furniture: state.furniture.filter((piece) => piece.id !== id),
    })),

  undo: () =>
    set((state) => {
      if (state.past.length === 0) return state
      lastChange = { id: null, time: 0 }
      const step = state.past.at(-1)
      return {
        ...step,
        past: state.past.slice(0, -1),
        future: [sameParts(state, step), ...state.future],
      }
    }),

  redo: () =>
    set((state) => {
      if (state.future.length === 0) return state
      const step = state.future[0]
      return {
        ...step,
        past: [...state.past, sameParts(state, step)],
        future: state.future.slice(1),
      }
    }),
}))

export default useRoomStore
