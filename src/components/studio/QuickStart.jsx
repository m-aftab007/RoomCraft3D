// For everybody who would rather click than write: which room, how large and
// which style. It only puts a sentence together and sends it, so it also
// shows how to ask for the next room.

import { useState } from 'react'
import Icon from '../Icon.jsx'
import styles, { styleOrder } from '../../planner/styles.jsx'

const rooms = [
  { id: 'bedroom', name: 'Bedroom', size: [12, 14] },
  { id: 'living room', name: 'Living room', size: [16, 14] },
  { id: 'drawing room', name: 'Drawing room', size: [18, 14] },
  { id: 'dining room', name: 'Dining room', size: [13, 12] },
  { id: 'kitchen', name: 'Kitchen', size: [12, 10] },
  { id: 'kids room', name: 'Kids room', size: [12, 12] },
  { id: 'study', name: 'Study', size: [11, 10] },
  { id: 'bathroom', name: 'Bathroom', size: [8, 7] },
]
const words = { warm: 'warm modern', scandi: 'Scandinavian', fresh: 'fresh blue' }
const [LEAST, MOST] = [5, 45] // feet, what the planner can draw

const Stepper = ({ label, value, onChange }) => {
  const set = (next) => onChange(Math.min(MOST, Math.max(LEAST, next)))
  const button = 'rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-slate-700 disabled:opacity-30'
  return (
    <div className="flex flex-1 items-center justify-between rounded-xl border border-slate-700 bg-slate-950/40 px-2 py-1.5">
      <span className="pl-1 text-xs text-slate-400">{label}</span>
      <span className="flex items-center">
        <button type="button" disabled={value <= LEAST} aria-label={`${label}: one foot less`} onClick={() => set(value - 1)} className={button}>
          <Icon name="minus" className="h-3.5 w-3.5" />
        </button>
        <span className="w-11 text-center text-sm font-semibold text-slate-100 tabular-nums">{value} ft</span>
        <button type="button" disabled={value >= MOST} aria-label={`${label}: one foot more`} onClick={() => set(value + 1)} className={button}>
          <Icon name="plus" className="h-3.5 w-3.5" />
        </button>
      </span>
    </div>
  )
}

const QuickStart = ({ onStart, busy }) => {
  const [room, setRoom] = useState(rooms[0])
  const [size, setSize] = useState(rooms[0].size)
  const [style, setStyle] = useState('warm')

  const start = (event) => {
    event.preventDefault()
    onStart(`${room.name}, ${size[0]} by ${size[1]} feet, ${words[style] || styles[style].name.toLowerCase()} style`)
  }

  return (
    <form onSubmit={start} className="studio-float thin-scroll max-h-full w-full max-w-sm space-y-5 overflow-y-auto p-5">
      <h2 className="text-lg font-bold text-slate-50">Or start with a few clicks</h2>

      <fieldset>
        <legend className="mb-2 text-xs font-medium text-slate-400">Room</legend>
        <div className="grid grid-cols-2 gap-1.5">
          {rooms.map((one) => (
            <button
              key={one.id}
              type="button"
              aria-pressed={one === room}
              onClick={() => {
                setRoom(one)
                setSize(one.size)
              }}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-left text-sm font-medium text-slate-300 transition-colors hover:border-slate-500 aria-pressed:border-brand-500 aria-pressed:bg-brand-500/15 aria-pressed:text-brand-300"
            >
              {one.name}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-xs font-medium text-slate-400">Inside, from wall to wall</legend>
        <div className="flex gap-2">
          <Stepper label="Wide" value={size[0]} onChange={(width) => setSize([width, size[1]])} />
          <Stepper label="Long" value={size[1]} onChange={(depth) => setSize([size[0], depth])} />
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-xs font-medium text-slate-400">Style</legend>
        <div className="grid grid-cols-4 gap-1.5">
          {styleOrder.map((id) => {
            const { name, wall, main, second, wood } = styles[id]
            return (
              <button
                key={id}
                type="button"
                aria-pressed={id === style}
                onClick={() => setStyle(id)}
                className="group rounded-xl border border-slate-700 p-1 text-center transition-colors hover:border-slate-500 aria-pressed:border-brand-500 aria-pressed:bg-brand-500/15"
              >
                {/* the wall, the sofa, the armchairs and the wood */}
                <span className="grid h-9 grid-cols-3 grid-rows-[3fr_2fr] overflow-hidden rounded-lg" aria-hidden="true">
                  <span className="col-span-3" style={{ background: wall }} />
                  <span style={{ background: main.color }} />
                  <span style={{ background: second.color }} />
                  <span style={{ background: wood }} />
                </span>
                <span className="mt-1 block truncate text-[0.68rem] font-medium text-slate-300 group-aria-pressed:text-brand-300">{id === 'scandi' ? 'Scandi' : name.replace(' modern', '')}</span>
              </button>
            )
          })}
        </div>
      </fieldset>

      <button disabled={busy} className="w-full rounded-xl bg-(image:--brass) py-2.5 font-semibold text-ink transition hover:bg-(image:--brass-lit) disabled:opacity-40">
        Design this room
      </button>
    </form>
  )
}

export default QuickStart
