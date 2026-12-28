// The 2D plan: a <canvas> that shows the room and turns mouse actions into
// changes in the stores.
//
// The data only moves one way. The mouse never draws anything itself, it
// calls a store action (addWall, addOpening, moveFurniture...). The store
// changes, this component renders again and repaints the canvas from the
// store. The 3D view listens to the same store, which is what keeps the two
// views in sync.

import { useEffect, useReducer, useRef, useState } from 'react'
import { useDrop } from 'react-dnd'
import useRoomStore from '../../store/useRoomStore.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import drawPlan from '../../canvas/drawPlan.jsx'
import createGlide from '../../canvas/glide.jsx'
import { floorPicture, topPicture } from '../../canvas/planPictures.jsx'
import useThemeStore from '../../store/useThemeStore.jsx'
import { feet } from '../../lib/units.jsx'
import {
  PIXELS_PER_METRE,
  snap,
  samePoint,
  findItemAt,
  findCornerAt,
  placeOpening,
  slideOpening,
  canMoveCorner,
  getBounds,
} from '../../canvas/geometry.jsx'

// space kept around the room when it is fitted on screen: some pixels, and
// two feet on every side for door swings, which reach outside the walls
const FIT_MARGIN = 40
const FIT_EXTRA = feet(2)
// the furthest a fit zooms in, so a single small piece does not fill the screen
const FIT_MAX_ZOOM = 2

const cursors = { select: 'cursor-default', hand: 'cursor-grab' }

const PlanCanvas = () => {
  const canvasRef = useRef(null)
  // Size of the canvas on screen. This is about the browser window, not the
  // room, so it is fine as local state.
  const [size, setSize] = useState({ width: 0, height: 0 })

  const walls = useRoomStore((state) => state.walls)
  const openings = useRoomStore((state) => state.openings)
  const furniture = useRoomStore((state) => state.furniture)
  const floorColor = useRoomStore((state) => state.floorColor)
  const floorStyle = useRoomStore((state) => state.floorStyle)
  const addWall = useRoomStore((state) => state.addWall)
  const addOpening = useRoomStore((state) => state.addOpening)
  const addFurniture = useRoomStore((state) => state.addFurniture)
  const moveFurniture = useRoomStore((state) => state.moveFurniture)
  const moveOpening = useRoomStore((state) => state.moveOpening)
  const moveCorner = useRoomStore((state) => state.moveCorner)
  const checkpoint = useRoomStore((state) => state.checkpoint)

  // draws the plan once more, when a picture of a piece has arrived
  const [, repaint] = useReducer((times) => times + 1, 0)

  // the plan is drawn in other colours in the light theme
  const theme = useThemeStore((state) => state.theme)

  const tool = useEditorStore((state) => state.tool)
  const zoom = useEditorStore((state) => state.zoom)
  const pan = useEditorStore((state) => state.pan)
  const cursor = useEditorStore((state) => state.cursor)
  const draftStart = useEditorStore((state) => state.draftStart)
  const placingItem = useEditorStore((state) => state.placingItem)
  const selectedId = useEditorStore((state) => state.selectedId)
  const dragging = useEditorStore((state) => state.dragging)
  const setTool = useEditorStore((state) => state.setTool)
  const setCursor = useEditorStore((state) => state.setCursor)
  const setDraftStart = useEditorStore((state) => state.setDraftStart)
  const setSelectedId = useEditorStore((state) => state.setSelectedId)
  const setDragging = useEditorStore((state) => state.setDragging)
  const panBy = useEditorStore((state) => state.panBy)
  const cancel = useEditorStore((state) => state.cancel)
  const showNames = useEditorStore((state) => state.showNames)
  const fitPending = useEditorStore((state) => state.fitPending)
  const showArea = useEditorStore((state) => state.showArea)
  const covered = useEditorStore((state) => state.covered)
  // where furniture is on its way to a new place
  const [glide] = useState(createGlide)

  const scale = PIXELS_PER_METRE * zoom // pixels per metre right now
  // `pan` is shown in the middle of the part that no panel covers. This is
  // the point in the middle of the whole canvas.
  const center = { x: pan.x + covered.right / 2 / scale, y: pan.y + covered.bottom / 2 / scale }

  // Where a wall corner lands for a mouse position: on an existing corner
  // when the mouse is within ten pixels of one, so new walls join old ones
  // exactly (also corners of projects drawn before the grid was in feet),
  // otherwise on the nearest grid point.
  const cornerAt = (point) => {
    const corner = findCornerAt(point, walls, 10 / scale)
    return corner ? { ...corner } : { x: snap(point.x), y: snap(point.y) }
  }

  // previews of what the next click would add
  const snapPoint = tool === 'wall' ? cornerAt(cursor) : null
  const draft = snapPoint && draftStart ? { start: draftStart, end: snapPoint } : null
  const ghost =
    tool === 'door' || tool === 'window' ? placeOpening(tool, cursor, walls, openings) : null
  const ghostPiece = placingItem ? { ...placingItem, x: cursor.x, y: cursor.y, rotation: 0 } : null

  // keep the canvas the same size as the space it is given
  useEffect(() => {
    const canvas = canvasRef.current
    const observer = new ResizeObserver(() => {
      setSize({ width: canvas.clientWidth, height: canvas.clientHeight })
    })
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  // Zoom to show the whole room when asked to (see fitPending in the editor
  // store). It waits until the canvas has its size.
  useEffect(() => {
    if (!fitPending || !size.width) return
    const { walls, furniture } = useRoomStore.getState()
    if (walls.length === 0 && furniture.length === 0) {
      showArea(1, { x: 0, y: 0 })
      return
    }

    const bounds = getBounds({ walls, furniture })
    const box = {
      minX: bounds.minX - FIT_EXTRA,
      maxX: bounds.maxX + FIT_EXTRA,
      minY: bounds.minY - FIT_EXTRA,
      maxY: bounds.maxY + FIT_EXTRA,
    }
    const margin = Math.min(FIT_MARGIN, size.width * 0.03) // little on a phone
    const fitX = (size.width - covered.right - margin * 2) / ((box.maxX - box.minX || 1) * PIXELS_PER_METRE)
    const fitY = (size.height - covered.bottom - margin * 2) / ((box.maxY - box.minY || 1) * PIXELS_PER_METRE)
    showArea(Math.min(fitX, fitY, FIT_MAX_ZOOM), { x: (box.minX + box.maxX) / 2, y: (box.minY + box.maxY) / 2 })
  }, [fitPending, size, covered, showArea])

  // The mouse wheel (or two fingers on a touchpad) moves the view; with Ctrl
  // held (or a touchpad pinch, which the browser sends the same way) it
  // zooms in on the point under the mouse. This listener is added by hand
  // because React's onWheel cannot stop the browser from zooming the whole
  // page on Ctrl + wheel.
  useEffect(() => {
    const canvas = canvasRef.current
    const onWheel = (e) => {
      e.preventDefault()
      const editor = useEditorStore.getState()
      if (e.ctrlKey) {
        const box = canvas.getBoundingClientRect()
        const { right, bottom } = editor.covered
        const offset = { x: e.clientX - box.left - (box.width - right) / 2, y: e.clientY - box.top - (box.height - bottom) / 2 }
        editor.zoomAt(Math.exp(-e.deltaY * 0.0025), offset, PIXELS_PER_METRE)
      } else {
        const scale = PIXELS_PER_METRE * editor.zoom
        editor.panBy(e.deltaX / scale, e.deltaY / scale)
      }
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [])

  // Repaint after every render. There is no dependency list on purpose: the
  // component only renders when a value it reads above has changed, and
  // every one of those values affects the picture.
  useEffect(() => {
    const ctx = canvasRef.current.getContext('2d')
    const { pieces, gliding } = glide(furniture, dragging !== null)
    drawPlan(ctx, size, {
      walls,
      openings,
      furniture: pieces,
      gliding,
      zoom,
      center,
      selectedId,
      draft,
      ghost,
      ghostPiece,
      snapPoint,
      showCorners: tool === 'select',
      theme,
      pictureOf: (piece) => topPicture(piece, repaint),
      floor: floorPicture({ floorColor, floorStyle }, repaint),
      floorColor,
      showNames,
    })
    if (!gliding) return
    const next = requestAnimationFrame(repaint)
    return () => cancelAnimationFrame(next)
  })

  // Turns a position on the screen into a position on the plan, in metres.
  // The middle of the canvas shows the point `center`, so we measure from the
  // middle and add it.
  const toPlan = (clientX, clientY) => {
    const box = canvasRef.current.getBoundingClientRect()
    return {
      x: (clientX - box.left - box.width / 2) / scale + center.x,
      y: (clientY - box.top - box.height / 2) / scale + center.y,
    }
  }

  // Furniture dragged from the sidebar is dropped here. react-dnd tells us
  // where the mouse was let go, and the piece is added with its centre there.
  const [, drop] = useDrop({
    accept: 'furniture',
    drop: (item, monitor) => {
      const mouse = monitor.getClientOffset()
      const point = toPlan(mouse.x, mouse.y)
      addFurniture(item, point.x, point.y)
      // back to the select tool, so the new piece can be moved straight away
      setTool('select')
    },
  })

  // A wall can be drawn in two ways, and both work at the same time:
  //   click, click, click   each press adds a wall from the last corner
  //   press, drag, release  one wall from where the button went down to where it came up
  // Pressing the button places a corner at once, there is nothing to wait for.
  const handleMouseDown = (e) => {
    // the middle button moves the view, so stop the browser's own scroll mode
    if (e.button === 1) e.preventDefault()
    if (e.button !== 0) return // everything below is for the left button
    const point = toPlan(e.clientX, e.clientY)

    if (tool === 'wall') {
      const corner = cornerAt(point)
      if (draftStart && !samePoint(corner, draftStart)) addWall(draftStart, corner)
      // the next wall starts at this corner, so a room is drawn in one go
      setDraftStart(corner)
    } else if (tool === 'select') {
      // Pressing on something also picks it up. What is being dragged is
      // written to `dragging`, and handleMouseMove moves it.
      // Wall corners are checked first. 10 / scale is ten pixels in metres,
      // so a corner is as easy to hit when zoomed out as when zoomed in.
      const corner = findCornerAt(point, walls, 10 / scale)
      if (corner) {
        setSelectedId(null)
        setDragging({ kind: 'corner', point: corner, saved: false })
        return
      }

      const id = findItemAt(point, { walls, openings, furniture })
      setSelectedId(id)
      const piece = furniture.find((p) => p.id === id)
      if (piece) {
        // dx and dy remember where on the piece it was grabbed
        const grab = { dx: point.x - piece.x, dy: point.y - piece.y }
        setDragging({ kind: 'furniture', id, ...grab, saved: false })
      } else if (openings.some((o) => o.id === id)) {
        setDragging({ kind: 'opening', id, saved: false })
      }
    } else if (tool === 'door' || tool === 'window') {
      const opening = placeOpening(tool, point, walls, openings)
      if (opening) addOpening(opening)
    } else if (tool === 'furniture') {
      // the item stays in hand, so the same piece can be placed again and again
      addFurniture(placingItem, point.x, point.y)
    }
    // the hand tool does nothing on press, it moves the view in handleMouseMove
  }

  const handleMouseMove = (e) => {
    // e.buttons tells which buttons are held down right now: 1 is left, 4 is middle
    const leftHeld = (e.buttons & 1) !== 0
    const middleHeld = (e.buttons & 4) !== 0

    // Moving the view: movementX and movementY are how many pixels the mouse
    // moved since the last event. The view goes the opposite way, so the
    // plan follows the mouse like a sheet of paper being pushed around.
    if ((tool === 'hand' && leftHeld) || middleHeld) {
      panBy(-e.movementX / scale, -e.movementY / scale)
      return
    }

    const point = toPlan(e.clientX, e.clientY)
    setCursor(point)
    if (!dragging) return

    // on the first movement of a drag, remember the room for undo (once)
    let drag = dragging
    if (!drag.saved) {
      checkpoint()
      drag = { ...drag, saved: true }
      setDragging(drag)
    }

    if (drag.kind === 'furniture') {
      // taking dx and dy off keeps the piece under the mouse where it was grabbed
      moveFurniture(drag.id, point.x - drag.dx, point.y - drag.dy)
    } else if (drag.kind === 'opening') {
      // a door or window slides along its wall, and stops at another opening
      const opening = openings.find((o) => o.id === drag.id)
      const offset = slideOpening(opening, point, walls, openings)
      if (offset !== null) moveOpening(drag.id, offset)
    } else {
      // A corner jumps from grid point to grid point. The drag keeps the
      // corner's current position, because that is how its walls are found.
      const target = { x: snap(point.x), y: snap(point.y) }
      if (!samePoint(target, drag.point) && canMoveCorner(drag.point, target, walls, openings)) {
        moveCorner(drag.point, target)
        setDragging({ ...drag, point: target })
      }
    }
  }

  const handleMouseUp = (e) => {
    if (e.button !== 0) return
    setDragging(null)

    // The button came up on a different corner than it went down on, so the
    // wall was drawn by dragging. That wall is finished and the chain ends.
    if (tool === 'wall' && draftStart) {
      const corner = cornerAt(toPlan(e.clientX, e.clientY))
      if (!samePoint(corner, draftStart)) {
        addWall(draftStart, corner)
        setDraftStart(null)
      }
    }
  }

  const dpr = window.devicePixelRatio || 1

  return (
    // react-dnd needs an element to watch for drops. The arrow function is
    // there because React 19 expects a ref function to return nothing.
    <div
      ref={(node) => {
        drop(node)
      }}
      className="absolute inset-0"
    >
      <canvas
        ref={canvasRef}
        // the real pixel size, see the note about sharp screens in drawPlan
        width={size.width * dpr}
        height={size.height * dpr}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => setDragging(null)}
        // a double click ends the chain of walls
        onDoubleClick={() => setDraftStart(null)}
        // the right button cancels, like Esc, instead of opening the browser menu
        onContextMenu={(e) => {
          e.preventDefault()
          cancel()
        }}
        className={
          'h-full w-full ' + (dragging ? 'cursor-move' : cursors[tool] || 'cursor-crosshair')
        }
      />
    </div>
  )
}

export default PlanCanvas
