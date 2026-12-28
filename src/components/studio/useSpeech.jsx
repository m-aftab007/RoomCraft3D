// Speaking instead of typing, in browsers that can turn speech into text
// (Chrome, Edge and Safari; most of them do it on their maker's servers).
//
//   onText   called with everything heard so far, again and again while
//            somebody speaks
// Returns { can, listening, toggle }.

import { useEffect, useRef, useState } from 'react'

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition

const useSpeech = (onText) => {
  const [listening, setListening] = useState(false)
  const engine = useRef(null)
  useEffect(() => () => engine.current?.abort(), [])

  const toggle = () => {
    if (engine.current) return engine.current.stop()
    const listener = new Recognition()
    listener.lang = 'en-IN' // English as it is spoken here
    listener.interimResults = true
    listener.onresult = ({ results }) => onText([...results].map(([best]) => best.transcript).join(' ').trim())
    listener.onend = () => {
      engine.current = null
      setListening(false)
    }
    engine.current = listener
    setListening(true)
    listener.start()
  }
  return { can: Boolean(Recognition), listening, toggle }
}

export default useSpeech
