// All the controls for one piece of furniture: everything for a made one,
// size and colours for a model file.
//
//   piece          { recipe } or { model }, with its size and colors
//   parts          of a model file, from useParts
//   onChange       called with the fields that change
//   part, onPart   which part is open; a click on the 3D model sets it

import { useState } from 'react'
import ColorParts from './ColorParts.jsx'
import RecipeControls from './RecipeControls.jsx'
import Section from './Section.jsx'
import SizeRows from './SizeRows.jsx'
import { rebuilt } from '../../maker/change.jsx'
import { completeRecipe } from '../../maker/recipe.jsx'

const FILE_LIMITS = [[0.1, 0.05, 0.02], [5, 5, 3.05]] // a model file can be any size that fits a room

// Shrinks or grows all three sides together, as far as the limits allow
const inProportion = (size, change) => {
  const [side] = Object.keys(change)
  const names = ['width', 'depth', 'height']
  const wanted = change[side] / size[side]
  const times = Math.min(...names.map((n, i) => FILE_LIMITS[1][i] / size[n]), Math.max(...names.map((n, i) => FILE_LIMITS[0][i] / size[n]), wanted))
  return Object.fromEntries(names.map((n) => [n, size[n] * times]))
}

const PieceControls = ({ piece, parts, onChange, part, onPart }) => {
  const [together, setTogether] = useState(true)
  const { width, depth, height } = piece
  const size = { width, depth, height }

  if (piece.recipe) return <RecipeControls recipe={completeRecipe(piece.recipe)} size={size} onChange={(next) => onChange(rebuilt(piece, next))} part={part} onPart={onPart} />

  return (
    <>
      <Section title="Size">
        <SizeRows size={size} limits={FILE_LIMITS} onChange={(change) => onChange(together ? inProportion(size, change) : change)} />
        <label className="mt-3 flex items-center gap-2 text-xs text-slate-400">
          <input type="checkbox" checked={together} onChange={(e) => setTogether(e.target.checked)} className="accent-brand-500" />
          Keep its proportions
        </label>
      </Section>
      {parts.length > 0 && <ColorParts parts={parts} colors={piece.colors} part={part} onPart={onPart} onChange={(colors) => onChange({ colors: Object.keys(colors).length ? colors : undefined })} />}
    </>
  )
}

export default PieceControls
