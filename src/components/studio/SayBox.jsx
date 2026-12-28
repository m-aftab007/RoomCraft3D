// The box to write in, or to speak into where the browser can listen. It
// grows with its text. Enter sends, Shift and Enter begins a new line.
//
//   value, onChange   the words in it
//   onSend            called with them; the box is emptied
//   busy              true while the last message is being worked on
//   children          more buttons, in front of the microphone
//   rows, className   how high the empty box is and what is around it; if
//                     left out, it is the end of a conversation

import { useEffect, useRef } from 'react'
import Icon from '../Icon.jsx'
import useSpeech from './useSpeech.jsx'

const SayBox = ({ value, onChange, onSend, busy = false, placeholder, children, rows = 1, className = 'border-t border-slate-800 p-3 sm:p-4' }) => {
  const field = useRef(null)
  const { can, listening, toggle } = useSpeech(onChange)

  useEffect(() => {
    field.current.style.height = 'auto'
    field.current.style.height = Math.min(field.current.scrollHeight, 150) + 'px'
  }, [value])

  const submit = (event) => {
    event.preventDefault()
    if (!value.trim() || busy) return
    onSend(value)
    onChange('')
  }

  return (
    <form onSubmit={submit} className={className}>
      <div className="flex items-end gap-2 rounded-2xl border border-slate-700 bg-slate-950/60 p-2 transition focus-within:border-brand-500 focus-within:shadow-[0_0_0_4px_rgba(224,156,51,0.18)]">
        <textarea
          ref={field}
          rows={rows}
          value={value}
          maxLength={600}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e)
          }}
          placeholder={listening ? 'I am listening' : placeholder}
          aria-label="Your message"
          className={'thin-scroll max-h-[150px] flex-1 resize-none bg-transparent px-2 py-1.5 text-slate-100 outline-none placeholder:text-slate-500 ' + (rows > 1 ? 'text-base leading-6' : 'text-sm leading-5')}
        />
        {children}
        {can && (
          <button
            type="button"
            onClick={toggle}
            aria-pressed={listening}
            title={listening ? 'Stop listening' : 'Speak instead of typing. Your browser turns the speech into text, usually online.'}
            aria-label={listening ? 'Stop listening' : 'Speak'}
            className={'rounded-xl p-2 transition-colors ' + (listening ? 'bg-red-500/20 text-red-400' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100')}
          >
            <Icon name="mic" className="h-4.5 w-4.5" />
          </button>
        )}
        <button disabled={!value.trim() || busy} aria-label="Send" className="rounded-xl bg-(image:--brass) p-2 text-ink transition hover:bg-(image:--brass-lit) disabled:opacity-35">
          <Icon name="send" className="h-4.5 w-4.5" />
        </button>
      </div>
    </form>
  )
}

export default SayBox
