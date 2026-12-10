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
// The furniture is shown as pictures of the real 3D models from the
// editor's catalogue, rendered once from this same angle by
// tools/furniture-sprites (public/landing/furniture). Pictures keep the
// landing page light: about 55 KB for all of them, where the model files
// are several megabytes.

import { useEffect, useRef, useState } from 'react'
import rooms, { spriteName } from './roomDrawingRooms.jsx'
import sprites from './roomDrawingSprites.jsx'
import furnitureCatalogue from '../../data/furniture.jsx'
import {
  iso,
  toPoints,
  wallsOf,
  shade,
  progress,
  easeOut,
  easeInOut,
  easeOutBack,
} from './roomDrawingMath.jsx'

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

// every catalogue item by id, for the sizes of the pieces
const catalogue = Object.fromEntries(
  furnitureCatalogue.flatMap((group) => group.items).map((item) => [item.id, item]),
)

// The footprint of a catalogue piece on the floor: x, y = back corner,
// w along x, d along y. A piece turned to face +x or -x lies sideways.
const footprintOf = (item) => {
  const { width, depth } = catalogue[item.piece]
  const sideways = item.facing === '+x' || item.facing === '-x'
  const w = sideways ? depth : width
  const d = sideways ? width : depth
  return { x: item.x - w / 2, y: item.y - d / 2, w, d }
}

// how far back a piece stands: further ones are drawn first, so nearer
// ones cover them. Flat things (rugs) always go first.
const depthOf = (item) => {
  if (item.box) return item.h < 0.05 ? -Infinity : item.x + item.w / 2 + item.y + item.d / 2
  return item.x + item.y
}

// walls are worked out once, when the page loads
const prepared = rooms.map((room) => ({ ...room, walls: wallsOf(room.floor) }))

const pictureUrl = (name) => `/landing/furniture/${name}.webp`

// grid lines every metre (solid) and every half metre (dotted)
const GRID = []
for (let i = -7; i <= 7; i += 0.5) {
  const dotted = i % 1 !== 0
  GRID.push({ from: [i, -7], to: [i, 7], dotted })
  GRID.push({ from: [-7, i], to: [7, i], dotted })
}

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

// A piece without a model: a box with its top and the two sides that face
// the viewer. `lift` raises it off the floor while it drops in.
const Box = ({ item, lift, opacity }) => {
  const { x, y, w, d, h, color } = item
  const z0 = lift
  const z1 = lift + h
  return (
    <g opacity={opacity}>
      {/* the side facing down-left (+y) */}
      <polygon
        points={toPoints([
          [x, y + d, z0],
          [x + w, y + d, z0],
          [x + w, y + d, z1],
          [x, y + d, z1],
        ])}
        fill={shade(color, 0.15)}
      />
      {/* the side facing down-right (+x) */}
      <polygon
        points={toPoints([
          [x + w, y, z0],
          [x + w, y + d, z0],
          [x + w, y + d, z1],
          [x + w, y, z1],
        ])}
        fill={shade(color, 0.3)}
      />
      <polygon
        points={toPoints([
          [x, y, z1],
          [x + w, y, z1],
          [x + w, y + d, z1],
          [x, y + d, z1],
        ])}
        fill={color}
      />
    </g>
  )
}

// A catalogue piece: a soft shadow on the floor under it, and the picture
// of its model, placed so the picture's anchor is on the piece's centre.
const Piece = ({ item, lift, opacity }) => {
  const name = spriteName(item)
  const sprite = sprites[name]
  const { x, y, w, d } = footprintOf(item)
  const [sx, sy] = iso(item.x, item.y, lift)
  return (
    <g>
      {/* the shadow darkens as the piece comes down */}
      <polygon
        points={toPoints([
          [x, y, 0],
          [x + w, y, 0],
          [x + w, y + d, 0],
          [x, y + d, 0],
        ])}
        fill="#000"
        opacity={0.25 * opacity}
      />
      <image
        href={pictureUrl(name)}
        x={sx - sprite.anchorX}
        y={sy - sprite.anchorY}
        width={sprite.width}
        height={sprite.height}
        opacity={opacity}
      />
    </g>
  )
}

// a wall's face, from height 0 to h
const wallFace = (wall, h) =>
  toPoints([
    [...wall.a, 0],
    [...wall.b, 0],
    [...wall.b, h],
    [...wall.a, h],
  ])

// a door or window: part of a wall's face
const openingFace = (wall, { from, to, bottom, top }) => {
  const at = (s, z) => [wall.a[0] + wall.ux * s, wall.a[1] + wall.uy * s, z]
  return toPoints([at(from, bottom), at(to, bottom), at(to, top), at(from, top)])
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

  // the walls' colours, the same as the logo: dark blue on the left side
  // of the picture, light blue on the right
  const wallColour = (wall) => (wall.alongX ? '#60a5fa' : '#2563eb')

  const drawWall = (wall, height) => (
    <g key={wall.a.join()}>
      <polygon points={wallFace(wall, height)} fill={wallColour(wall)} stroke="#1e3a8a" strokeWidth="1" />
      {/* the top edge, a lighter line */}
      <polyline points={toPoints([[...wall.a, height], [...wall.b, height]])} stroke="#bfdbfe" strokeWidth="2" />
    </g>
  )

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
              stroke="#334155"
              strokeWidth="1"
              strokeDasharray={line.dotted ? '2 4' : undefined}
              opacity={line.dotted ? 0.5 : 0.8}
            />
          ))}
        </g>

        <g opacity={roomOpacity}>
          {/* the floor, amber like the logo, fades in as the walls rise */}
          <polygon points={toPoints(room.floor.map((p) => [...p, 0]))} fill="#f59e0b" opacity={rise * 0.9} />

          {/* step 1: the outline, a wide soft band with a thin line on top */}
          {trace.length > 1 && (
            <g opacity={outlineOpacity} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <polyline points={toPoints(trace.map((p) => [...p, 0]))} stroke="#3b82f6" strokeOpacity="0.3" strokeWidth="12" />
              <polyline points={toPoints(trace.map((p) => [...p, 0]))} stroke="#dbeafe" strokeWidth="2" />
            </g>
          )}

          {/* step 3: back walls, then their doors and windows */}
          {rise > 0 && backWalls.map((wall) => drawWall(wall, WALL_HEIGHT * rise))}
          {openingsIn > 0 &&
            room.openings.map((opening) => (
              <polygon
                key={opening.wall + '-' + opening.from}
                points={openingFace(room.walls[opening.wall], opening)}
                fill={opening.kind === 'door' ? '#1e293b' : '#bae6fd'}
                stroke="#eff6ff"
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
              return <circle key={i} cx={sx} cy={sy} r={5 * pop} fill="#0f172a" stroke="#93c5fd" strokeWidth="2" />
            })}
            {drawing && <circle cx={iso(...pen)[0]} cy={iso(...pen)[1]} r="4" fill="#dbeafe" />}
          </g>

          {/* step 2: the length of every wall, just outside it */}
          {room.walls.map((wall, i) => {
            const p = progress(t, TIME.labels + i * 0.12, 0.3)
            if (p === 0 || labelsOut === 1) return null
            const [sx, sy] = iso(wall.mid[0] + wall.nx * 0.55, wall.mid[1] + wall.ny * 0.55)
            const text = wall.length.toFixed(1) + ' m'
            const width = text.length * 7 + 14
            return (
              <g
                key={i}
                opacity={p * (1 - labelsOut)}
                transform={`translate(${sx} ${sy}) scale(${0.6 + 0.4 * easeOutBack(p)})`}
              >
                <rect x={-width / 2} y="-11" width={width} height="22" rx="11" fill="#0f172a" stroke="#3b82f6" />
                <text textAnchor="middle" dy="4" fontSize="12" fill="#dbeafe">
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
              (i === step ? 'border-blue-500 bg-blue-500/15 text-blue-300' : 'border-slate-800 text-slate-500')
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
