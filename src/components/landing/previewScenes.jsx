// The two little scenes that play inside the editor window of the
// "Built for everyone" section (EditorPreview.jsx), one per tab. They are
// drawn like the real editor's 2D plan, in its dark colours, and loop
// every 8 seconds with CSS animations (EditorPreview.css):
//
//   HomeScene     a sofa is dragged from the library into the room, and
//                 the plan shows it fits, with the walkway left in front
//   DesignScene   the sofa's fabric is changed through four colours, then
//                 the plan is shared as a link
//
// Every shape is drawn where the animation ends, so with the animations
// switched off (less motion) each scene simply shows its finished state.
// All sizes are in the SVG's own units: the plan is 6 by 4 metres at
// about 47 units per metre.

// the colours of the editor's dark plan (see canvas/drawPlan.jsx)
const WALL = '#e2e8f0'
const OPENING = '#7dd3fc'
const FURNITURE = '#94a3b8'
const FURNITURE_FILL = 'rgb(148 163 184 / 0.12)'
const LABEL = '#94a3b8'
const PAPER = '#0f172a' // the window's background, used to cut wall gaps

// The mouse pointer. The animation moves it; its tip is at 0, 0.
const Pointer = ({ className }) => (
  <g className={'ps-pointer ' + className}>
    <path
      d="M0 0 L0 15 L4 11.5 L7 18 L9.6 16.9 L6.7 10.5 L11.6 10.5 Z"
      fill="#fff"
      stroke="#0f172a"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </g>
)

// The room: four walls, a door with its swing in the bottom wall, a
// window in the top wall, and the wall lengths.
const Room = () => (
  <g>
    <rect x="50" y="30" width="280" height="190" fill="none" stroke={WALL} strokeWidth="3" />
    {/* the window: a gap in the wall with two thin glass lines */}
    <rect x="120" y="27" width="80" height="6" fill={PAPER} />
    <line x1="120" y1="28.5" x2="200" y2="28.5" stroke={OPENING} strokeWidth="1.2" />
    <line x1="120" y1="31.5" x2="200" y2="31.5" stroke={OPENING} strokeWidth="1.2" />
    {/* the door: a gap, the door leaf and its swing */}
    <rect x="250" y="217" width="40" height="6" fill={PAPER} />
    <line x1="250" y1="220" x2="250" y2="182" stroke={OPENING} strokeWidth="1.5" />
    <path d="M250 182 A38 38 0 0 1 288 220" fill="none" stroke={OPENING} strokeWidth="1" strokeDasharray="3 3" />
    {/* wall lengths */}
    <text x="190" y="20" textAnchor="middle" fontSize="9" fill={LABEL}>
      20 ft
    </text>
    <text x="38" y="125" textAnchor="middle" fontSize="9" fill={LABEL} transform="rotate(-90 38 125)">
      13 ft
    </text>
  </g>
)

// a plain piece of furniture, the way the 2D plan draws it
const Piece = (props) => <rect rx="3" fill={FURNITURE_FILL} stroke={FURNITURE} strokeWidth="1.4" {...props} />

// The sofa, drawn around its own middle: 0.9 m deep, 2.2 m long, standing
// against the left wall with its back (the inner line) to the wall.
const Sofa = ({ className = '', shapeClass = '', fill = FURNITURE_FILL }) => (
  <g className={className}>
    <rect className={shapeClass} x="-20" y="-52" width="40" height="104" rx="4" fill={fill} stroke={FURNITURE} strokeWidth="1.4" />
    <line x1="-12" y1="-49" x2="-12" y2="49" stroke={FURNITURE} strokeWidth="1" />
    <line x1="-12" y1="-17" x2="20" y2="-17" stroke={FURNITURE} strokeWidth="0.8" />
    <line x1="-12" y1="17" x2="20" y2="17" stroke={FURNITURE} strokeWidth="0.8" />
  </g>
)

// the side panel on the right of the plan, like the editor's sidebar
const Panel = ({ title, children }) => (
  <g>
    <rect x="345" y="30" width="88" height="190" rx="8" fill="#1e293b" stroke="#334155" />
    <text x="355" y="47" fontSize="9" fontWeight="600" fill="#cbd5e1">
      {title}
    </text>
    {children}
  </g>
)

// a row of the furniture library: a small picture and a name
const LibraryRow = ({ y, name, className = '', children }) => (
  <g>
    <rect className={className} x="352" y={y} width="74" height="26" rx="5" fill={PAPER} stroke="#334155" />
    {children}
    <text x="384" y={y + 16} fontSize="8.5" fill="#cbd5e1">
      {name}
    </text>
  </g>
)

export const HomeScene = () => (
  <svg viewBox="0 0 440 250" className="h-full w-full" fontFamily="inherit" aria-hidden="true">
    <Room />
    {/* the rug, the coffee table and the TV unit are already there */}
    <rect x="110" y="88" width="150" height="104" rx="4" fill="none" stroke="#475569" strokeDasharray="4 3" />
    <Piece x="150" y="120" width="60" height="34" />
    <Piece x="306" y="95" width="18" height="70" />

    <Panel title="Library">
      <LibraryRow y={58} name="Sofa" className="ps-home-row">
        <rect x="358" y="64" width="20" height="14" rx="2" fill="none" stroke={FURNITURE} />
      </LibraryRow>
      <LibraryRow y={90} name="Armchair">
        <rect x="361" y="96" width="14" height="14" rx="2" fill="none" stroke={FURNITURE} />
      </LibraryRow>
      <LibraryRow y={122} name="Lamp">
        <circle cx="368" cy="135" r="6" fill="none" stroke={FURNITURE} />
      </LibraryRow>
    </Panel>

    {/* the sofa, dragged out of the library to the left wall */}
    <g transform="translate(76 145)">
      <Sofa className="ps-home-sofa" shapeClass="ps-home-sofa-shape" />
    </g>

    {/* once it is down: the walkway in front of it, and that it fits */}
    <g className="ps-pop">
      <line x1="97" y1="137" x2="149" y2="137" stroke="#4ade80" strokeWidth="1" />
      <line x1="97" y1="133" x2="97" y2="141" stroke="#4ade80" strokeWidth="1" />
      <line x1="149" y1="133" x2="149" y2="141" stroke="#4ade80" strokeWidth="1" />
      <text x="123" y="131" textAnchor="middle" fontSize="8" fill="#4ade80">
        3' 7"
      </text>
    </g>
    <g className="ps-pop">
      <rect x="52" y="70" width="48" height="17" rx="8.5" fill="#16a34a" />
      <text x="76" y="81.5" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#fff">
        ✓ Fits
      </text>
    </g>

    <Pointer className="ps-home-pointer" />
  </svg>
)

// the four fabrics the sofa is shown in, left to right
const SWATCHES = ['#64748b', '#3b82f6', '#10b981', '#f59e0b']

export const DesignScene = () => (
  <svg viewBox="0 0 440 250" className="h-full w-full" fontFamily="inherit" aria-hidden="true">
    <Room />
    <text x="190" y="196" textAnchor="middle" fontSize="13" fontWeight="600" fill="#334155">
      260 sq ft
    </text>
    <Piece x="150" y="120" width="60" height="34" />
    <Piece x="306" y="95" width="18" height="70" />
    <Piece x="222" y="42" width="34" height="32" />
    <circle cx="312" cy="200" r="9" fill="rgb(16 185 129 / 0.15)" stroke="#34d399" strokeWidth="1.2" />

    {/* the sofa, selected, its fabric changing colour */}
    <g transform="translate(76 145)">
      <rect x="-24" y="-56" width="48" height="112" rx="6" fill="none" stroke="#f59e0b" strokeWidth="1" strokeDasharray="3 3" />
      <Sofa shapeClass="ps-design-fabric" fill="rgb(245 158 11 / 0.55)" />
    </g>

    <Panel title="Material">
      <text x="355" y="62" fontSize="7.5" fill={LABEL}>
        Sofa fabric
      </text>
      {SWATCHES.map((colour, i) => (
        <circle key={colour} cx={362 + i * 20} cy="78" r="7" fill={colour} />
      ))}
      {/* the ring around the chosen swatch, drawn at the last one */}
      <circle className="ps-design-ring" cx="422" cy="78" r="9.5" fill="none" stroke="#fff" strokeWidth="1.5" />
      <text x="355" y="108" fontSize="7.5" fill={LABEL}>
        Wood finish
      </text>
      <rect x="355" y="115" width="32" height="12" rx="3" fill="#92400e" />
      <rect x="392" y="115" width="32" height="12" rx="3" fill="#d6a76c" />
      {/* the share button */}
      <rect className="ps-design-share" x="353" y="187" width="72" height="22" rx="6" fill="#2563eb" />
      <text x="389" y="201" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#fff">
        Share link
      </text>
    </Panel>

    {/* the message after sharing */}
    <g className="ps-design-toast">
      <rect x="140" y="226" width="100" height="20" rx="10" fill="#052e16" stroke="#22c55e" />
      <text x="190" y="239.5" textAnchor="middle" fontSize="8.5" fill="#bbf7d0">
        ✓ Link copied
      </text>
    </g>

    <Pointer className="ps-design-pointer" />
  </svg>
)
