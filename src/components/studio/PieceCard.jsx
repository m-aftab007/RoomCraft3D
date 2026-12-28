// A click on a piece in the Room Designer opens this card: what it is, and
// the usual changes with one click. Each click sends a normal message, so
// the conversation stays complete and Undo works for it too.
//
//   piece   the piece as it stands in the design
//   word    what it is called in a message, like "wardrobe"

import Icon from '../Icon.jsx'
import { formatLength } from '../../lib/units.jsx'

const colors = [
  ['white', '#f2f0ea'],
  ['beige', '#d3bf9f'],
  ['grey', '#8d8f90'],
  ['dark blue', '#2a3f5f'],
  ['green', '#3f6b52'],
  ['brown', '#6d4a33'],
]

const button = 'rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-brand-500/70 hover:text-brand-300 disabled:opacity-40'

const PieceCard = ({ piece, word, busy, onSay, onClose }) => (
  <div className="studio-float studio-rise w-full max-w-md p-3.5">
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-slate-50">{piece.name}</p>
        <p className="text-xs text-slate-400 tabular-nums">
          {formatLength(piece.width)} × {formatLength(piece.depth)}, {formatLength(piece.height)} high
        </p>
      </div>
      <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100">
        <Icon name="close" className="h-4 w-4" />
      </button>
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-1.5">
      <button type="button" disabled={busy} onClick={() => onSay(`Make the ${word} bigger`)} className={button}>Bigger</button>
      <button type="button" disabled={busy} onClick={() => onSay(`Make the ${word} smaller`)} className={button}>Smaller</button>
      <button type="button" disabled={busy} onClick={() => onSay(`Move the ${word} to another wall`)} className={button}>Another wall</button>
      <button type="button" disabled={busy} onClick={() => onSay(`Remove the ${word}`)} className={button}>Take it out</button>
      <span className="ml-auto flex gap-1.5">
        {colors.map(([name, color]) => (
          <button
            key={name}
            type="button"
            disabled={busy}
            onClick={() => onSay(`Make the ${word} ${name}`)}
            title={name}
            aria-label={`Make it ${name}`}
            style={{ backgroundColor: color }}
            className="h-6 w-6 rounded-full border border-black/25 shadow-inner transition-transform hover:scale-115 disabled:opacity-40"
          />
        ))}
      </span>
    </div>
  </div>
)

export default PieceCard
