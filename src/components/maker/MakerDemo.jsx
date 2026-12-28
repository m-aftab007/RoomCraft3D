// Shows what the furniture maker does: a sentence is typed, the piece flies
// together, and after a while the next one follows. Used on the Model Maker
// page while nothing has been made yet.
//
//   sentences   what is built, one after another
//   onSay       called with the sentence when it is clicked
//   className   must place it, with relative or absolute, and give its height

import { useMemo } from 'react'
import ModelStage from './ModelStage.jsx'
import useModel from './useModel.jsx'
import useTyping from './useTyping.jsx'
import readWords from '../../maker/readWords.jsx'
import toItem from '../../maker/toItem.jsx'

const MakerDemo = ({ sentences, onSay, className = '' }) => {
  const { text, typed, sentence, last } = useTyping(sentences)
  const piece = useMemo(() => {
    if (!last) return null
    const { recipe, size } = readWords(last)
    return toItem(recipe, size)
  }, [last])
  const { object, of } = useModel(piece)

  return (
    <div className={className}>
      {object && <ModelStage object={object} size={of} arriving turning clear={96} label={piece.name} className="absolute inset-0" />}
      <button
        type="button"
        onClick={() => onSay(sentence)}
        title="Build this one"
        className="studio-float absolute bottom-[8%] left-1/2 w-max max-w-[86%] -translate-x-1/2 px-5 py-3 text-center font-display text-base font-semibold text-slate-50 sm:text-lg"
      >
        <span aria-hidden="true">
          {text}
          {!typed && <span className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.2em] bg-brand-400" />}
        </span>
        <span className="sr-only">{sentence}</span>
      </button>
    </div>
  )
}

export default MakerDemo
