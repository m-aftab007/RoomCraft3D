// State of the editor screen itself, not of the room.
//
// This is kept apart from useRoomStore because none of it belongs to the
// design: which view is open or how far we are zoomed in should not be saved
// with a layout or shared in a link. It is still a store (and not useState)
// because several components need the same values, for example the zoom is
// changed in the sidebar and shown again in the status bar.

import { create } from 'zustand'

export const MIN_ZOOM = 0.25
export const MAX_ZOOM = 4
const ZOOM_STEP = 0.25

const clampZoom = (zoom) => Math.min(Math.max(zoom, MIN_ZOOM), MAX_ZOOM)

// the help line over the canvas can be hidden; remembered for the next visit
const HINTS_KEY = 'editor-hints-hidden'

const useEditorStore = create((set) => ({
  view: '2d', // '2d' or '3d'
  // how the 3D view is looked at: 'orbit' turns around the room from
  // outside, 'walk' is a first-person view from inside
  cameraMode: 'orbit',
  showMeasurements: true, // wall length labels in the 3D view
  showNames: true, // the names and sizes of the furniture on the plan
  seeInside: true, // lower the walls that stand between the camera and the room
  tool:'select', // 'select', 'hand', 'wall', 'door', 'window' or 'furniture'
  zoom: 1, // 1 means 100%
  // The point of the plan (in metres) shown in the middle of the canvas.
  // Moving the view only changes this point. The plan itself has no edges,
  // so a room can be drawn anywhere.
  pan: { x: 0, y: 0 },
  cursor: { x: 0, y: 0 }, // mouse position on the plan, in metres
  draftStart: null, // first corner of the wall being drawn, or null
  placingItem: null, // the catalogue item the furniture tool places, or null
  selectedId: null, // id of the selected wall, opening or furniture, or null
  // The panels at the right side. Only one of them is open.
  customising: false, // changes the selected piece (CustomisePanel.jsx)
  arranging: false, // arranges the whole room (ArrangePanel.jsx)
  assisting: null, // the AI panel (Assistant.jsx): the name of its open tab, or null
  // how many pixels of the work area such a panel covers (hooks/usePanelSpace)
  covered: { right: 0, bottom: 0 },
  // What is being dragged with the select tool, or null. One of:
  //   { kind: 'furniture', id, dx, dy, saved }  dx, dy: how far from its centre it was grabbed
  //   { kind: 'opening', id, saved }            a door or window
  //   { kind: 'corner', point, saved }          a wall corner, point is where it is now
  // saved turns true once the room has been remembered for undo.
  dragging: null,
  // True when the plan should zoom to show the whole room (on opening a
  // project, the Fit button, the F key). PlanCanvas does it and sets it back
  // to false, because only the canvas knows how much space there is. If the
  // 3D view is open, the fit waits until the plan is shown again.
  fitPending: false,
  shortcutsOpen: false, // the keyboard shortcuts panel (ShortcutsPanel.jsx)
  hintsHidden: localStorage.getItem(HINTS_KEY) === '1',

  setView: (view) => set({ view }),
  setCameraMode: (cameraMode) => set({ cameraMode }),
  toggleMeasurements: () => set((state) => ({ showMeasurements: !state.showMeasurements })),
  toggleNames: () => set((state) => ({ showNames: !state.showNames })),
  toggleSeeInside: () => set((state) => ({ seeInside: !state.seeInside })),
  // changing tool also drops a half drawn wall, the selection and the furniture in hand
  setTool: (tool) =>
    set({ tool, draftStart: null, placingItem: null, selectedId: null, dragging: null }),
  // picks a catalogue item up, every click on the plan then places one
  startPlacing: (item) =>
    set({ tool: 'furniture', placingItem: item, draftStart: null, selectedId: null }),
  setCursor: (cursor) => set({ cursor }),
  setDraftStart: (point) => set({ draftStart: point }),
  setSelectedId: (id) => set({ selectedId: id }),
  setCustomising: (customising) => set({ customising, arranging: false, assisting: null }),
  setArranging: (arranging) => set({ arranging, customising: false, assisting: null }),
  setAssisting: (assisting) => set({ assisting, customising: false, arranging: false }),
  setDragging: (dragging) => set({ dragging }),

  // What Esc and the right mouse button do: stop the wall being drawn, or if
  // there is none, put the tool down.
  cancel: () =>
    set((state) =>
      state.draftStart
        ? { draftStart: null }
        : { tool: 'select', placingItem: null, selectedId: null }
    ),

  // moves the view by dx and dy metres
  panBy: (dx, dy) => set((state) => ({ pan: { x: state.pan.x + dx, y: state.pan.y + dy } })),

  // Math.min and Math.max keep the zoom inside its limits
  zoomIn: () => set((state) => ({ zoom: Math.min(state.zoom + ZOOM_STEP, MAX_ZOOM) })),
  zoomOut: () => set((state) => ({ zoom: Math.max(state.zoom - ZOOM_STEP, MIN_ZOOM) })),
  // back to 100% with the starting point in the middle
  resetView: () => set({ zoom: 1, pan: { x: 0, y: 0 } }),

  requestFit: () => set({ fitPending: true }),
  // sets zoom and centre at once (the fit, see PlanCanvas)
  showArea: (zoom, pan) => set({ zoom: clampZoom(zoom), pan, fitPending: false }),
  // Zooms by `factor` while keeping the plan point under the mouse in place,
  // the way maps zoom. offset is how far the mouse is from the canvas middle,
  // in pixels; pixelsPerMetre is the scale at 100%.
  zoomAt: (factor, offset, pixelsPerMetre) =>
    set((state) => {
      const zoom = clampZoom(state.zoom * factor)
      const before = pixelsPerMetre * state.zoom
      const after = pixelsPerMetre * zoom
      return {
        zoom,
        pan: {
          x: state.pan.x + offset.x / before - offset.x / after,
          y: state.pan.y + offset.y / before - offset.y / after,
        },
      }
    }),

  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
  setHintsHidden: (hintsHidden) => {
    localStorage.setItem(HINTS_KEY, hintsHidden ? '1' : '0')
    set({ hintsHidden })
  },
}))

export default useEditorStore
