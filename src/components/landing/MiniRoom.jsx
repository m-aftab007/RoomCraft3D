// A small isometric bedroom drawn in SVG, floating behind the closing call to
// action (CallToAction.jsx). It is a glassy white model on the green band.
//
// Everything is placed in room units (a 4 x 4 floor, walls 2.4 high) and
// turned into screen points by iso(). Each piece is a <g className="cta-piece">
// with its own --delay, so the pieces drop in one after another (see
// CallToAction.css). Their resting place is the finished room, so with
// reduced motion the room is simply there.

const S = 34 // pixels per room unit

// room point (x along the right wall, y along the left wall, z up) -> "X,Y"
const iso = (x, y, z = 0) => `${((x - y) * 0.866 * S).toFixed(1)},${((x + y) * 0.5 * S - z * S).toFixed(1)}`

// the same point as circle centre props: <circle {...at(x, y, z)} />
const at = (x, y, z) => {
  const [cx, cy] = iso(x, y, z).split(',')
  return { cx, cy }
}

const points = (...corners) => corners.map((c) => iso(...c)).join(' ')

// A box seen from the front: its top and the two faces that point at us.
// z is where it stands (the pillow stands on the bed), h its height.
const Box = ({ x0, x1, y0, y1, z = 0, h, top = 0.9, light = 0.55, dark = 0.35 }) => {
  const t = z + h
  return (
    <>
      <polygon points={points([x1, y0, z], [x1, y1, z], [x1, y1, t], [x1, y0, t])} fill="white" fillOpacity={dark} />
      <polygon points={points([x0, y1, z], [x1, y1, z], [x1, y1, t], [x0, y1, t])} fill="white" fillOpacity={light} />
      <polygon points={points([x0, y0, t], [x1, y0, t], [x1, y1, t], [x0, y1, t])} fill="white" fillOpacity={top} />
    </>
  )
}

const Piece = ({ delay, children }) => (
  <g className="cta-piece" style={{ '--delay': delay + 's' }}>
    {children}
  </g>
)

const MiniRoom = () => {
  return (
    <svg viewBox="-130 -100 260 250" className="cta-room" aria-hidden="true">
      {/* floor and the two back walls */}
      <polygon points={points([0, 0], [4, 0], [4, 4], [0, 4])} fill="white" fillOpacity="0.12" />
      <polygon points={points([0, 0, 0], [4, 0, 0], [4, 0, 2.4], [0, 0, 2.4])} fill="white" fillOpacity="0.2" />
      <polygon points={points([0, 0, 0], [0, 4, 0], [0, 4, 2.4], [0, 0, 2.4])} fill="white" fillOpacity="0.1" />
      {/* window on the left wall */}
      <polygon points={points([0, 2.4, 1], [0, 3.4, 1], [0, 3.4, 1.8], [0, 2.4, 1.8])} fill="#cfe6dc" fillOpacity="0.55" />

      <Piece delay={0.2}>
        {/* rug */}
        <polygon points={points([1.2, 1.9], [3.2, 1.9], [3.2, 3.3], [1.2, 3.3])} fill="white" fillOpacity="0.22" />
      </Piece>
      <Piece delay={0.4}>
        {/* wardrobe against the right wall */}
        <Box x0={2.5} x1={3.8} y0={0} y1={0.6} h={1.9} />
      </Piece>
      <Piece delay={0.6}>
        {/* bed with its headboard and pillow */}
        <Box x0={0} x1={0.15} y0={0.4} y1={2} h={0.9} />
        <Box x0={0.15} x1={2.2} y0={0.4} y1={2} h={0.45} />
        <Box x0={0.25} x1={0.75} y0={0.6} y1={1.8} z={0.45} h={0.15} top={1} />
      </Piece>
      <Piece delay={0.8}>
        {/* bedside table with an amber lamp */}
        <Box x0={0} x1={0.5} y0={2.2} y1={2.7} h={0.5} />
        <circle {...at(0.25, 2.45, 0.75)} r="5" fill="#f0c36d" className="cta-lamp" />
      </Piece>
      <Piece delay={1}>
        {/* plant in the far corner */}
        <Box x0={3.3} x1={3.7} y0={3.2} y1={3.6} h={0.4} />
        <circle {...at(3.5, 3.4, 0.75)} r="9" fill="#6ee7b7" fillOpacity="0.85" />
      </Piece>
    </svg>
  )
}

export default MiniRoom
