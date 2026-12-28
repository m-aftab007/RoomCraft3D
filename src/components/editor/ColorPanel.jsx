// Panel in the corner of the 3D view for choosing the wall paint and the
// floor: a ready-made one, or any colour in any finish. It only writes the
// choice to the room store, the 3D scene repaints itself from there. Because
// walls and floor are part of the design, they are saved and shared along
// with it.
//
// It starts closed as a small button, so it does not cover the room.

import { useState } from 'react'
import Icon from '../Icon.jsx'
import useRoomStore from '../../store/useRoomStore.jsx'
import { floors, floorStyles, wallColors } from '../../data/finishes.jsx'

// One row: a label, the ready-made choices, and a picker for any other colour.
const ColorRow = ({ label, choices, isChosen, color, onChoose, onColor }) => {
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-slate-400">{label}</p>
      <div className="flex items-center gap-1.5">
        {choices.map((choice) => (
          <button
            key={choice.name}
            type="button"
            title={choice.name}
            aria-label={choice.name}
            aria-pressed={isChosen(choice)}
            onClick={() => onChoose(choice)}
            style={{ backgroundColor: choice.color }}
            className={
              'h-6 w-6 rounded-full border-2 transition-transform hover:scale-110 ' +
              (isChosen(choice) ? 'border-brand-400 ring-2 ring-brand-400/40' : 'border-slate-700 hover:border-slate-400')
            }
          />
        ))}
        {/* the browser's own colour picker, for a colour not in the list */}
        <input
          type="color"
          title="Any other colour"
          aria-label={`Any other colour: ${label.toLowerCase()}`}
          value={color}
          onChange={(e) => onColor(e.target.value)}
          className="ml-0.5 h-6 w-8 cursor-pointer rounded border border-slate-700 bg-transparent"
        />
      </div>
    </div>
  )
}

const ColorPanel = () => {
  const wallColor = useRoomStore((state) => state.wallColor)
  const floorColor = useRoomStore((state) => state.floorColor)
  const floorStyle = useRoomStore((state) => state.floorStyle)
  const setWallColor = useRoomStore((state) => state.setWallColor)
  const setFloor = useRoomStore((state) => state.setFloor)
  const [open, setOpen] = useState(false)

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="absolute bottom-4 left-4 flex items-center gap-2.5 rounded-2xl border border-slate-700 bg-slate-900/90 py-2 pr-4 pl-2.5 text-sm font-semibold text-slate-200 shadow-lg backdrop-blur transition-colors hover:border-slate-500"
      >
        {/* the wall and the floor as they are now */}
        <span className="grid h-7 w-7 grid-rows-[3fr_2fr] overflow-hidden rounded-lg border border-slate-600">
          <span style={{ backgroundColor: wallColor }} />
          <span style={{ backgroundColor: floorColor }} />
        </span>
        Walls &amp; floor
      </button>
    )
  }

  return (
    <div className="absolute bottom-4 left-4 space-y-3 rounded-2xl border border-slate-700 bg-slate-900/90 p-4 shadow-xl backdrop-blur">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-100">Walls &amp; floor</h2>
        <button type="button" title="Close" aria-label="Close" onClick={() => setOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100">
          <Icon name="close" className="h-4 w-4" />
        </button>
      </div>

      <ColorRow
        label="Wall paint"
        choices={wallColors}
        isChosen={(choice) => choice.color === wallColor}
        color={wallColor}
        onChoose={(choice) => setWallColor(choice.color)}
        onColor={setWallColor}
      />
      <ColorRow
        label="Floor"
        choices={floors}
        isChosen={(choice) => choice.color === floorColor && choice.style === floorStyle}
        color={floorColor}
        onChoose={setFloor}
        onColor={(color) => setFloor({ color })}
      />

      {/* the same colour in another finish */}
      <div className="flex gap-1">
        {Object.entries(floorStyles).map(([style, name]) => (
          <button
            key={style}
            type="button"
            aria-pressed={style === floorStyle}
            onClick={() => setFloor({ style })}
            className={
              'rounded-lg border px-2 py-1 text-xs font-medium transition-colors ' +
              (style === floorStyle ? 'border-brand-500/50 bg-brand-500/15 text-brand-300' : 'border-slate-700 text-slate-400 hover:text-slate-100')
            }
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}

export default ColorPanel
