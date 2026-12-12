// The glossy isometric icons of the editor's sidebar (the drawing tools,
// "The Structure" and "The Furniture"). The drawings are in
// icon3dShapes.jsx; the hover lift and tilt are in Icon3D.css.
//
//   name   select, hand, wall, door, window, structure, furniture, pin,
//          hidePanel, undo or redo
//   small  leaves out the fine lines, for the narrow strip where the
//          icons are only about 24 pixels and the lines would blur
//   on     the icon of the chosen tool: drawn a little larger
//
// The edges have a thin dark outline, which keeps the light faces visible
// on the light theme too. No gradients are used, so the same icon can be
// on screen twice without the copies' colours getting mixed up.

import shapes from './icon3dShapes.jsx'
import './Icon3D.css'

const OUTLINE = { stroke: '#0b1220', strokeOpacity: 0.5, strokeWidth: 1, strokeLinejoin: 'round' }

const Icon3D = ({ name, small = false, on = false, className = 'h-7 w-7' }) => {
  const list = shapes[name].filter((shape) => !(small && shape.detail))

  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={'icon3d icon3d--' + name + ' ' + (on ? 'icon3d--on ' : '') + className}>
      {list.map((shape, i) => {
        // a flat icon's thickness: a copy moved down and to the right.
        // turn is a part's own rotation (the hand's thumb).
        const shift = [shape.shift && 'translate(1.8 2.2)', shape.turn].filter(Boolean).join(' ') || undefined

        // rectangles and circles of the front-view icons (door, window)
        const paint = {
          fill: shape.fill,
          opacity: shape.opacity,
          stroke: shape.stroke,
          strokeWidth: shape.stroke ? 1 : undefined,
        }
        if (shape.image) return <image key={i} {...shape.image} />
        if (shape.rect) return <rect key={i} {...shape.rect} {...paint} />
        if (shape.circle) return <circle key={i} {...shape.circle} {...paint} />

        if (shape.path && shape.line) {
          return (
            <path
              key={i}
              d={shape.path}
              transform={shift}
              fill="none"
              stroke={shape.line}
              strokeOpacity={shape.opacity}
              strokeWidth={shape.width || 2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )
        }
        if (shape.path) {
          return (
            <path
              key={i}
              d={shape.path}
              transform={shift}
              fill={shape.fill}
              opacity={shape.opacity}
              stroke={shape.stroke}
              strokeWidth={shape.stroke ? 1.5 : undefined}
              strokeLinejoin="round"
            />
          )
        }
        if (shape.line) {
          return (
            <polyline
              key={i}
              points={shape.points}
              fill="none"
              stroke={shape.line}
              strokeOpacity={shape.opacity}
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          )
        }
        return <polygon key={i} points={shape.points} fill={shape.fill} {...OUTLINE} />
      })}
    </svg>
  )
}

export default Icon3D
