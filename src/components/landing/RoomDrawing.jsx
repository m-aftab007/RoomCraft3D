// The animation on the right of the landing page hero: on an isometric
// grid a room is drawn corner by corner, its walls are measured, the walls
// rise into 3D, a door and a window appear and the furniture drops in.
// Then it fades out and the next room starts. Inspired by the hero of
// lucide.dev, which draws its icons on a grid in the same way.
//
// It is plain SVG redrawn by React from a clock (no video, no library):
// `t` is the time in seconds inside the current room's cycle, and every
// part works out from `t` how far along it is. The rooms are in
// roomDrawingRooms.jsx, the maths in roomDrawingMath.jsx.
//
// The shapes it is made of (grid, walls, furniture) are in
// roomDrawingParts.jsx and roomDrawingHelpers.jsx, shared with the steps on the landing page
// (StepScene.jsx).
//
// The furniture is shown as pictures of the real 3D models from the
// editor's catalogue, rendered once from this same angle by
// tools/furniture-sprites (public/landing/furniture). Pictures keep the
// landing page light: about 55 KB for all of them, where the model files
// are several megabytes.

import { useEffect, useRef, useState } from 'react'
import rooms from './roomDrawingRooms.jsx'
import sprites from './roomDrawingSprites.jsx'
import { iso, toPoints, wallsOf, progress, easeOut, easeInOut, easeOutBack } from './roomDrawingMath.jsx'
import { Box, Piece, Wall } from './roomDrawingParts.jsx'
import { GRID, depthOf, openingFace, pictureUrl } from './roomDrawingHelpers.jsx'
import { toFeet } from '../../lib/units.jsx'

// when each step starts and how long it takes, in seconds
const TIME = {
  traceStart: 0.4,
  trace: 2.2,
  labels: 2.9,
  labelsOut: 3.9,
  rise: 4.0,
  riseLength: 1.2,
  openings: 5.3,
  furnish: 5.8,
  furnishGap: 0.35, // between two pieces of furniture
  fadeOut: 9.6,
}
const CYCLE = 10.2 // one room, from the first line to fully faded out

const WALL_HEIGHT = 2.4
const LOW_WALL = 0.35 // front walls stay low so they do not hide the room
const STEPS = ['Draw', 'Measure', 'Build in 3D', 'Furnish']

// walls are worked out once, when the page loads
const prepared = rooms.map((room) => ({ ...room, walls: wallsOf(room.floor) }))

// The clock, in seconds. It only runs while the animation is on screen.
// People who ask their system for less motion get one finished room
// that stands still.
const useClock = () => {
  const [reduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [clock, setClock] = useState(reduced ? 8.5 : 0)
  const boxRef = useRef(null)

  useEffect(() => {
    if (reduced) return
    let frame
    let last = performance.now()
    let visible = true
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    observer.observe(boxRef.current)

    const tick = (now) => {
      // at most 0.1 s per frame, so coming back to the tab does not jump.
      // The first frame's time can be a hair before `last`, which would
      // make the clock negative, so a step is never less than 0.
      const step = Math.min(Math.max((now - last) / 1000, 0), 0.1)
      last = now
      if (visible) setClock((c) => c + step)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [reduced])

  return [clock, boxRef]
}

const RoomDrawing = () => {
  const [clock, boxRef] = useClock()

  // fetch all the furniture pictures at the start, so none of them is
  // still on its way when its piece drops in
  useEffect(() => {
    for (const name of Object.keys(sprites)) new Image().src = pictureUrl(name)
  }, [])
  const room = prepared[Math.floor(clock / CYCLE) % prepared.length]
  const t = clock % CYCLE

  // ---- step 1: draw the outline ----
  const perimeter = room.walls.reduce((sum, wall) => sum + wall.length, 0)
  const drawn = easeInOut(progress(t, TIME.traceStart, TIME.trace)) * perimeter
  // the outline so far: whole walls, then part of the wall being drawn
  const trace = [room.floor[0]]
  const corners = [] // how far along the outline each corner is
  let walked = 0
  for (const wall of room.walls) {
    corners.push(walked)
    if (drawn >= walked + wall.length) {
      trace.push(wall.b)
    } else if (drawn > walked) {
      const s = drawn - walked
      trace.push([wall.a[0] + wall.ux * s, wall.a[1] + wall.uy * s])
    }
    walked += wall.length
  }
  const pen = trace[trace.length - 1]
  const drawing = drawn > 0 && drawn < perimeter
  // the outline and its handles fade as the walls rise
  const outlineOpacity = 1 - progress(t, TIME.rise, 0.6)

  // ---- step 2: the lengths ----
  const labelsOut = progress(t, TIME.labelsOut, 0.4)

  // ---- step 3: walls rise ----
  const rise = easeOut(progress(t, TIME.rise, TIME.riseLength))
  const backWalls = room.walls.filter((wall) => wall.back)
  // nearer walls are drawn later, so they cover the ones behind them
  const frontWalls = room.walls
    .filter((wall) => !wall.back)
    .sort((p, q) => p.mid[0] + p.mid[1] - (q.mid[0] + q.mid[1]))

  // ---- step 4: furnish ----
  const openingsIn = progress(t, TIME.openings, 0.4)
  // the order they are drawn in: flat things (rugs) first, then back to front
  const furniture = room.furniture
    .map((item, order) => ({ item, order }))
    .sort((p, q) => depthOf(p.item) - depthOf(q.item))

  // the whole room fades in at the start and out at the end
  const roomOpacity = progress(t, 0, 0.4) * (1 - progress(t, TIME.fadeOut, 0.6))
  const step = t < TIME.labels ? 0 : t < TIME.rise ? 1 : t < TIME.openings ? 2 : 3

  const drawWall = (wall, height) => <Wall key={wall.a.join()} wall={wall} height={height} />

  return (
    <div ref={boxRef} className="mx-auto w-full max-w-xl">
      <svg
        viewBox="0 0 600 420"
        className="h-auto w-full"
        role="img"
        aria-label="Animation: a room is drawn, measured, built in 3D and furnished"
      >
        <defs>
          {/* the grid fades out towards the edges */}
          <radialGradient id="room-drawing-fade">
            <stop offset="0.45" stopColor="#fff" />
            <stop offset="1" stopColor="#000" />
          </radialGradient>
          <mask id="room-drawing-mask">
            <rect width="600" height="420" fill="url(#room-drawing-fade)" />
          </mask>
        </defs>

        <g mask="url(#room-drawing-mask)">
          {GRID.map((line) => (
            <polyline
              key={line.from.join() + line.to.join()}
              points={toPoints([[...line.from, 0], [...line.to, 0]])}
              stroke="#2f4a41"
              strokeWidth="1"
              strokeDasharray={line.dotted ? '2 4' : undefined}
              opacity={line.dotted ? 0.5 : 0.8}
            />
          ))}
        </g>

        <g opacity={roomOpacity}>
          {/* the floor, amber like the logo, fades in as the walls rise */}
          <polygon points={toPoints(room.floor.map((p) => [...p, 0]))} fill="#e9a83f" opacity={rise * 0.9} />

          {/* step 1: the outline, a wide soft band with a thin line on top */}
          {trace.length > 1 && (
            <g opacity={outlineOpacity} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <polyline points={toPoints(trace.map((p) => [...p, 0]))} stroke="#3a9c7e" strokeOpacity="0.3" strokeWidth="12" />
              <polyline points={toPoints(trace.map((p) => [...p, 0]))} stroke="#e4efe9" strokeWidth="2" />
            </g>
          )}

          {/* step 3: back walls, then their doors and windows */}
          {rise > 0 && backWalls.map((wall) => drawWall(wall, WALL_HEIGHT * rise))}
          {openingsIn > 0 &&
            room.openings.map((opening) => (
              <polygon
                key={opening.wall + '-' + opening.from}
                points={openingFace(room.walls[opening.wall], opening)}
                fill={opening.kind === 'door' ? '#172823' : '#bfe6dc'}
                stroke="#f1f7f4"
                strokeWidth="1.5"
                opacity={openingsIn}
              />
            ))}

          {/* step 4: furniture drops in one piece after another */}
          {furniture.map(({ item, order }) => {
            const p = progress(t, TIME.furnish + order * TIME.furnishGap, 0.5)
            if (p === 0) return null
            const Shape = item.box ? Box : Piece
            return <Shape key={order} item={item} lift={(1 - easeOut(p)) * 1.4} opacity={Math.min(1, p * 2)} />
          })}

          {/* the low front walls go over the furniture */}
          {rise > 0 && frontWalls.map((wall) => drawWall(wall, LOW_WALL * rise))}

          {/* step 1: a round handle on every corner, and one on the pen */}
          <g opacity={outlineOpacity}>
            {room.walls.map((wall, i) => {
              const pop = easeOutBack(progress(drawn, corners[i], 0.4))
              if (pop <= 0) return null
              const [sx, sy] = iso(...wall.a)
              return <circle key={i} cx={sx} cy={sy} r={5 * pop} fill="#0f1c18" stroke="#9addca" strokeWidth="2" />
            })}
            {drawing && <circle cx={iso(...pen)[0]} cy={iso(...pen)[1]} r="4" fill="#e4efe9" />}
          </g>

          {/* step 2: the length of every wall, just outside it */}
          {room.walls.map((wall, i) => {
            const p = progress(t, TIME.labels + i * 0.12, 0.3)
            if (p === 0 || labelsOut === 1) return null
            const [sx, sy] = iso(wall.mid[0] + wall.nx * 0.55, wall.mid[1] + wall.ny * 0.55)
            const text = toFeet(wall.length, 0) + ' ft'
            const width = text.length * 7 + 14
            return (
              <g
                key={i}
                opacity={p * (1 - labelsOut)}
                transform={`translate(${sx} ${sy}) scale(${0.6 + 0.4 * easeOutBack(p)})`}
              >
                <rect x={-width / 2} y="-11" width={width} height="22" rx="11" fill="#0f1c18" stroke="#3a9c7e" />
                <text textAnchor="middle" dy="4" fontSize="12" fill="#e4efe9">
                  {text}
                </text>
              </g>
            )
          })}
        </g>
      </svg>

      {/* which step is playing, and the room's name */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs">
        {STEPS.map((label, i) => (
          <span
            key={label}
            className={
              'rounded-full border px-3 py-1 transition-colors duration-300 ' +
              (i === step ? 'border-brand-500 bg-brand-500/15 text-brand-300' : 'border-slate-800 text-slate-500')
            }
          >
            {label}
          </span>
        ))}
        {/* a fixed width, so the chips do not shift when the name changes */}
        <span className="ml-2 w-28 text-slate-500">{room.name}</span>
      </div>
    </div>
  )
}

export default RoomDrawing
