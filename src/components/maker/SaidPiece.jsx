// Builds a piece of furniture from a sentence and shows it, turning slowly,
// with its name and size on a label. While words are still being added, the
// last piece that could be understood stays.
//
//   words      the sentence
//   children   goes next to the name on the label
//   className  must place it, with relative or absolute, and give its height

import { useMemo, useState } from 'react'
import ModelStage from './ModelStage.jsx'
import useModel from './useModel.jsx'
import { formatLength } from '../../lib/units.jsx'
import readWords from '../../maker/readWords.jsx'
import toItem from '../../maker/toItem.jsx'
import '../studio/studio.css'

const SaidPiece = ({ words, children, className = '' }) => {
  const piece = useMemo(() => {
    const { recipe, size } = readWords(words)
    return recipe ? toItem(recipe, size) : null
  }, [words])
  const [shown, setShown] = useState(piece)
  if (piece && piece !== shown) setShown(piece)
  const { object } = useModel(shown)

  return (
    <div className={className}>
      {/* another kind of furniture flies together, a new colour just appears */}
      {object && <ModelStage object={object} size={shown} arriving={shown.recipe.type} turning clear={64} label={shown.name} className="absolute inset-0" />}
      <div className="absolute inset-x-0 bottom-0 flex justify-center px-3 pb-3" aria-live="polite">
        {words && !piece ? (
          <p className="studio-float px-4 py-2.5 text-center text-sm text-slate-200">Which piece is it? Try a sofa, a bed, a wardrobe or a lamp.</p>
        ) : (
          shown && (
            <div className="studio-float flex max-w-full items-center gap-4 py-2.5 pr-2.5 pl-4">
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-semibold text-slate-50 sm:text-base">{shown.name}</p>
                <p className="truncate text-xs text-slate-400 tabular-nums">
                  {formatLength(shown.width)} × {formatLength(shown.depth)} × {formatLength(shown.height)}
                  <span className="max-sm:hidden"> high</span>
                </p>
              </div>
              {children}
            </div>
          )
        )}
      </div>
    </div>
  )
}

export default SaidPiece
