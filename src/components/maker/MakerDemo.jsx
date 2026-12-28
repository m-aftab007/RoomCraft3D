// Shows what the furniture maker does: a sentence is typed, the piece flies
// together, and after a while the next one follows. Used where nothing has
// been made yet, on the Model Maker page and on the landing page.
//
//   sentences   what is built, one after another
//   onSay       called with a sentence that is clicked (optional)
//   className   must place it, with relative or absolute, and give its height

import { useEffect, useMemo, useState } from 'react'
import ModelStage from './ModelStage.jsx'
import useModel from './useModel.jsx'
import readWords from '../../maker/readWords.jsx'
import toItem from '../../maker/toItem.jsx'

const LETTER = 38 // ms to type one letter
const LOOK = 5200 // ms to look at the finished piece

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const MakerDemo = ({ sentences, onSay, className = '' }) => {
  const [turn, setTurn] = useState({ n: 0, letters: calm() ? 999 : 0 })
  const sentence = sentences[turn.n % sentences.length]
  const typed = turn.letters >= sentence.length

  // the piece stays while the next sentence is being typed
  const shown = typed ? turn.n : turn.n - 1
  const piece = useMemo(() => {
    if (shown < 0) return null
    const { recipe, size } = readWords(sentences[shown % sentences.length])
    return toItem(recipe, size)
  }, [sentences, shown])
  const { object } = useModel(piece)

  useEffect(() => {
    if (calm()) return
    const timer = setTimeout(() => {
      if (document.hidden) return setTurn((now) => ({ ...now })) // wait until somebody looks
      setTurn(typed ? { n: turn.n + 1, letters: 0 } : { n: turn.n, letters: turn.letters + 1 })
    }, typed ? LOOK : LETTER)
    return () => clearTimeout(timer)
  }, [turn, typed])

  const Tag = onSay ? 'button' : 'p'
  return (
    <div className={className}>
      {object && <ModelStage object={object} size={piece} arriving turning label={piece.name} className="absolute inset-0" />}
      <Tag
        {...(onSay ? { type: 'button', onClick: () => onSay(sentence), title: 'Build this one' } : {})}
        className="studio-float absolute bottom-[8%] left-1/2 w-max max-w-[86%] -translate-x-1/2 px-5 py-3 text-center font-display text-base font-semibold text-slate-50 sm:text-lg"
      >
        <span aria-hidden="true">
          {sentence.slice(0, turn.letters)}
          {!typed && <span className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.2em] bg-brand-400" />}
        </span>
        <span className="sr-only">{sentence}</span>
      </Tag>
    </div>
  )
}

export default MakerDemo
