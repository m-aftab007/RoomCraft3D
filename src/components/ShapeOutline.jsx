// A little drawing of a ready-made room (data/roomShapes) for the buttons
// that add one: its corners scaled into a 40 × 40 box.

const ShapeOutline = ({ corners, className = 'h-10 w-10' }) => {
  const size = Math.max(...corners.flatMap((c) => [c.x, c.y]))
  const points = corners.map((c) => `${4 + (c.x / size) * 32},${4 + (c.y / size) * 32}`).join(' ')
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <polygon
        points={points}
        fill="currentColor"
        fillOpacity="0.12"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export default ShapeOutline
