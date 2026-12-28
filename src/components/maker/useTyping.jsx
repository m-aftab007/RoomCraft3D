// Types one sentence after another, letter by letter, to show what could be
// written. Used by the demo on the Model Maker page and on the landing page.
//
//   sentences   what is typed, over and over
//   active      false while nobody is looking
//
// Returns { text, typed, sentence, last }: the letters so far, whether the
// sentence is complete, the whole sentence, and the last complete one (null
// at first), which stays while the next one is being typed.

import { useEffect, useState } from 'react'

const LETTER = 38 // ms to type one letter
const LOOK = 5200 // ms to look at the finished piece

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const useTyping = (sentences, active = true) => {
  const [turn, setTurn] = useState({ n: 0, letters: calm() ? 999 : 0 })
  const sentence = sentences[turn.n % sentences.length]
  const typed = turn.letters >= sentence.length
  const done = typed ? turn.n : turn.n - 1

  useEffect(() => {
    if (!active || calm()) return
    const timer = setTimeout(() => {
      if (document.hidden) return setTurn((now) => ({ ...now })) // wait until somebody looks
      setTurn(typed ? { n: turn.n + 1, letters: 0 } : { n: turn.n, letters: turn.letters + 1 })
    }, typed ? LOOK : LETTER)
    return () => clearTimeout(timer)
  }, [active, turn, typed])

  return { text: sentence.slice(0, turn.letters), typed, sentence, last: done < 0 ? null : sentences[done % sentences.length] }
}

export default useTyping
