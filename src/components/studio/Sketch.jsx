// A pencil drawing of a reading corner that draws itself. It hangs in the
// frame of the Image Studio before there is a picture, and again and again
// while one is being made.

const lines = [
  // the floor and the rug
  'M20 262 H380',
  'M70 282 C110 270 290 270 330 282 C290 294 110 294 70 282',
  // the armchair: back, wings, seat, arms, legs
  'M142 206 C134 160 136 118 150 104 C172 90 228 90 250 104 C264 118 266 160 258 206',
  'M160 196 C156 158 158 130 168 122 C184 114 216 114 232 122 C242 130 244 158 240 196',
  'M158 196 C180 188 220 188 242 196 C246 206 246 214 242 220 C220 226 180 226 158 220 C154 214 154 206 158 196',
  'M142 206 C122 190 116 200 118 214 C120 232 122 242 128 248 H272 C278 242 280 232 282 214 C284 200 278 190 258 206',
  'M158 220 V247 M242 220 V247',
  'M138 248 L132 272 M262 248 L268 272',
  // buttons in the back
  'M184 140 h.1 M200 136 h.1 M216 140 h.1 M190 160 h.1 M210 160 h.1',
  // the lamp
  'M318 262 V92 M300 262 H336',
  'M296 92 L306 58 H330 L340 92 Z',
  // the side table with a cup
  'M44 206 H104 M52 206 L48 262 M96 206 L100 262',
  'M64 206 V192 H80 V206 M80 195 C88 195 88 203 80 203',
  // the picture on the wall
  'M38 60 H98 V136 H38 Z M46 68 H90 V128 H46 Z M46 116 L60 96 L70 108 L78 98 L90 116',
]

const Sketch = ({ busy = false }) => (
  <svg viewBox="0 0 400 320" className={'sketch' + (busy ? ' is-busy' : '')} aria-hidden="true">
    {lines.map((d, i) => (
      <path key={d} d={d} pathLength="1" style={{ '--i': i }} />
    ))}
  </svg>
)

export default Sketch
