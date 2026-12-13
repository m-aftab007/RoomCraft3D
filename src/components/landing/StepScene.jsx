// The picture behind one of the three steps on the landing page
// (HowItWorks.jsx). All three show the same bedroom from the hero's
// animation, each one step further along:
//
//   draw      the outline is drawn corner by corner, then measured
//   furnish   the furniture drops onto the finished outline
//   build     the walls rise into 3D, then the door and window appear
//
// It is driven by `p`, from 0 to 1: how far the card has scrolled towards
// the middle of the screen. So the room builds as the page is scrolled,
// and goes back when it is scrolled back up.
//
// The shapes are the hero's (roomDrawingParts.jsx); only the grid, outline
// and labels get colours that suit this light section.

import { memo, useId } from 'react'
import rooms from './roomDrawingRooms.jsx'
import { iso, toPoints, wallsOf, progress, easeOut, easeInOut, easeOutBack } from './roomDrawingMath.jsx'
import { Box, Piece, Wall } from './roomDrawingParts.jsx'
import { GRID, depthOf, openingFace } from './roomDrawingHelpers.jsx'
import { toFeet } from '../../lib/units.jsx'

const WALL_HEIGHT = 2.4
const LOW_WALL = 0.35 // front walls stay low so they do not hide the room

// the bedroom, with its walls worked out once
const bedroom = rooms.find((room) => room.name === 'Bedroom')
const room = { ...bedroom, walls: wallsOf(bedroom.floor) }
const perimeter = room.walls.reduce((sum, wall) => sum + wall.length, 0)
const backWalls = room.walls.filter((wall) => wall.back)
// nearer walls are drawn later, so they cover the ones behind them
const frontWalls = room.walls
  .filter((wall) => !wall.back)
  .sort((a, b) => a.mid[0] + a.mid[1] - (b.mid[0] + b.mid[1]))
// the furniture in drawing order: flat things first, then back to front
const furniture = room.furniture
  .map((item, order) => ({ item, order }))
  .sort((a, b) => depthOf(a.item) - depthOf(b.item))

// The grid never changes, so it is drawn once and skipped when the card
// redraws on every frame of scrolling (memo). It fades out towards the
// edges through a mask.
const Grid = memo(function Grid() {
  const id = useId()
  return (
    <>
      <defs>
        <radialGradient id={id + 'fade'}>
          <stop offset="0.4" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </radialGradient>
        <mask id={id + 'mask'}>
          <rect width="600" height="420" fill={`url(#${id}fade)`} />
        </mask>
      </defs>
      <g mask={`url(#${id}mask)`}>
        {GRID.map((line) => (
          <polyline
            key={line.from.join() + line.to.join()}
            points={toPoints([[...line.from, 0], [...line.to, 0]])}
            stroke="#94a3b8"
            strokeWidth="1"
            strokeDasharray={line.dotted ? '2 4' : undefined}
            opacity={line.dotted ? 0.5 : 0.8}
          />
        ))}
      </g>
    </>
  )
})

// how far along each part is, from the step and p
const stateOf = (stage, p) => {
  if (stage === 'draw') {
    return {
      drawn: easeInOut(progress(p, 0, 0.8)) * perimeter,
      labels: p, // each label works out its own start from this
      furnish: 0,
      rise: 0,
      openings: 0,
    }
  }
  if (stage === 'furnish') return { drawn: perimeter, labels: 0, furnish: p, rise: 0, openings: 0 }
  return {
    drawn: perimeter,
    labels: 0,
    furnish: 1,
    rise: easeOut(progress(p, 0, 0.65)),
    openings: progress(p, 0.65, 0.3),
  }
}

const StepScene = ({ stage, p }) => {
  const { drawn, labels, furnish, rise, openings } = stateOf(stage, p)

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
  const outlineOpacity = 1 - Math.min(1, rise * 1.6)
  // the floor: a faint tint once the outline is closed, full as walls rise
  const floorOpacity = stage === 'draw' ? 0 : 0.3 + 0.6 * rise

  return (
    <svg viewBox="0 0 600 420" className="h-full w-full" aria-hidden="true">
      <Grid />

      <polygon points={toPoints(room.floor.map((point) => [...point, 0]))} fill="#f59e0b" opacity={floorOpacity} />

      {/* the outline, a wide soft band with a thin line on top */}
      {trace.length > 1 && (
        <g opacity={outlineOpacity} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polyline points={toPoints(trace.map((point) => [...point, 0]))} stroke="#3b82f6" strokeOpacity="0.25" strokeWidth="12" />
          <polyline points={toPoints(trace.map((point) => [...point, 0]))} stroke="#1d4ed8" strokeWidth="2" />
        </g>
      )}

      {rise > 0 && backWalls.map((wall) => <Wall key={wall.a.join()} wall={wall} height={WALL_HEIGHT * rise} />)}
      {openings > 0 &&
        room.openings.map((opening) => (
          <polygon
            key={opening.wall + '-' + opening.from}
            points={openingFace(room.walls[opening.wall], opening)}
            fill={opening.kind === 'door' ? '#1e293b' : '#bae6fd'}
            stroke="#eff6ff"
            strokeWidth="1.5"
            opacity={openings}
          />
        ))}

      {/* furniture drops in one piece after another */}
      {furniture.map(({ item, order }) => {
        const drop = progress(furnish, order * 0.13, 0.3)
        if (drop === 0) return null
        const Shape = item.box ? Box : Piece
        return <Shape key={order} item={item} lift={(1 - easeOut(drop)) * 1.4} opacity={Math.min(1, drop * 2)} />
      })}

      {/* the low front walls go over the furniture */}
      {rise > 0 && frontWalls.map((wall) => <Wall key={wall.a.join()} wall={wall} height={LOW_WALL * rise} />)}

      {/* a round handle on every corner, and one on the pen */}
      <g opacity={outlineOpacity}>
        {room.walls.map((wall, i) => {
          const pop = easeOutBack(progress(drawn, corners[i], 0.4))
          if (pop <= 0) return null
          const [sx, sy] = iso(...wall.a)
          return <circle key={i} cx={sx} cy={sy} r={5 * pop} fill="#fff" stroke="#2563eb" strokeWidth="2" />
        })}
        {drawing && <circle cx={iso(...pen)[0]} cy={iso(...pen)[1]} r="4" fill="#1d4ed8" />}
      </g>

      {/* the length of every wall, just outside it, once the outline is done */}
      {room.walls.map((wall, i) => {
        const shown = progress(labels, 0.82 + i * 0.04, 0.1)
        if (shown === 0) return null
        const [sx, sy] = iso(wall.mid[0] + wall.nx * 0.55, wall.mid[1] + wall.ny * 0.55)
        const text = toFeet(wall.length, 0) + ' ft'
        const width = text.length * 7 + 14
        return (
          <g key={i} opacity={shown} transform={`translate(${sx} ${sy}) scale(${0.6 + 0.4 * easeOutBack(shown)})`}>
            <rect x={-width / 2} y="-11" width={width} height="22" rx="11" fill="#fff" stroke="#3b82f6" />
            <text textAnchor="middle" dy="4" fontSize="12" fill="#1e3a8a">
              {text}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export default StepScene
