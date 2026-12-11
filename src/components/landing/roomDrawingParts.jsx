// The shapes the room animations on the landing page are made of: walls
// and furniture. Shared by the hero (RoomDrawing.jsx) and the three steps
// (StepScene.jsx), so a room looks the same in both. Everything is drawn
// in the isometric view of roomDrawingMath.jsx; the grid and other plain
// helpers are in roomDrawingHelpers.jsx.

import { iso, toPoints, shade } from './roomDrawingMath.jsx'
import { spriteName } from './roomDrawingRooms.jsx'
import sprites from './roomDrawingSprites.jsx'
import { footprintOf, pictureUrl, wallFace } from './roomDrawingHelpers.jsx'

// A piece without a model: a box with its top and the two sides that face
// the viewer. `lift` raises it off the floor while it drops in.
export const Box = ({ item, lift, opacity }) => {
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
export const Piece = ({ item, lift, opacity }) => {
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

// A wall standing `height` metres tall, in the colours of the logo: dark
// blue on the left side of the picture, light blue on the right, with a
// lighter line along its top edge.
export const Wall = ({ wall, height }) => (
  <g>
    <polygon
      points={wallFace(wall, height)}
      fill={wall.alongX ? '#60a5fa' : '#2563eb'}
      stroke="#1e3a8a"
      strokeWidth="1"
    />
    <polyline points={toPoints([[...wall.a, height], [...wall.b, height]])} stroke="#bfdbfe" strokeWidth="2" />
  </g>
)
