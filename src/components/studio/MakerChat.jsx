// The conversation of the Model Maker: say what to build, then what to
// change. The page shows the piece next to it.
//
//   onSay     sends words
//   onPhoto   called with a picture file; PhotoCard then shows it

import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon.jsx'
import PhotoCard from './PhotoCard.jsx'
import SayBox from './SayBox.jsx'
import useMakerStore from '../../store/useMakerStore.jsx'
import usePhotoStore from '../../store/usePhotoStore.jsx'
import { formatLength } from '../../lib/units.jsx'

const examples = ['Blue velvet sofa, 7 feet, golden legs', 'Round marble dining table for 6 people', 'Sheesham bed with carved headboard', 'Safed almari with 4 doors and mirror', 'Cane armchair with green seat']
const capital = (text) => text[0].toUpperCase() + text.slice(1)
const chip = 'rounded-full border border-brand-500/40 px-3 py-1.5 text-xs font-medium text-brand-300 transition-colors hover:border-brand-400 hover:bg-brand-500/12'

const Hello = ({ onSay, onPhoto }) => (
  <div className="flex min-h-full flex-col justify-end gap-4">
    <div>
      <h1 className="text-2xl leading-tight font-bold text-slate-50">What shall I build?</h1>
      <p className="mt-2 text-sm leading-6 text-slate-400">Name a piece of furniture with its colour, material and size, in English or Roman Urdu. It is built at once, and every part of it can be changed.</p>
    </div>
    <div className="space-y-2">
      {examples.map((text, i) => (
        <button
          key={text}
          type="button"
          onClick={() => onSay(text)}
          style={{ '--i': i }}
          className="studio-rise block w-full rounded-xl border border-slate-700 bg-slate-900/60 px-3.5 py-2.5 text-left text-sm leading-5 text-slate-300 transition-colors hover:border-brand-500/60 hover:text-slate-100"
        >
          {text}
        </button>
      ))}
    </div>
    <button type="button" onClick={onPhoto} className="flex items-center gap-3 rounded-xl border border-dashed border-slate-600 px-3.5 py-3 text-left transition-colors hover:border-brand-500/70">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-500/15 text-brand-300">
        <Icon name="camera" className="h-4.5 w-4.5" />
      </span>
      <span className="text-sm">
        <span className="block font-semibold text-slate-100">Or start from a photo</span>
        <span className="block text-xs leading-4 text-slate-400">Of furniture you own or like, or a picture from the Image Studio</span>
      </span>
    </button>
  </div>
)

const Answer = ({ message, isLast, onSay }) => {
  const { title, problem, piece, note, words = [], unknown = [], others = [], ideas = [] } = message
  return (
    <div className="space-y-2.5 text-sm">
      <p className={'studio-rise ' + (problem ? 'flex gap-2.5 leading-5 text-amber-300' : 'text-[0.95rem] leading-6 font-semibold text-slate-50')}>
        {problem && <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />}
        {title}
      </p>
      {piece && (
        <p className="studio-rise text-slate-400 tabular-nums">
          {formatLength(piece.width)} wide, {formatLength(piece.depth)} deep, {formatLength(piece.height)} high
        </p>
      )}
      {words.length > 0 && (
        <ul className="studio-rise flex flex-wrap gap-1.5" aria-label="Understood">
          {words.map((word) => (
            <li key={word.text || word} className="flex items-center gap-1.5 rounded-full bg-jade-500/15 py-1 pr-2.5 pl-1.5 text-xs font-medium text-jade-300">
              {word.color ? <span className="h-3.5 w-3.5 rounded-full border border-black/20" style={{ backgroundColor: word.color }} /> : <Icon name="check" className="h-3.5 w-3.5" />}
              {word.text || word}
            </li>
          ))}
        </ul>
      )}
      {others.length > 0 && <p className="studio-rise leading-5 text-slate-400">I build one piece at a time, so this is without the {others.join(' and the ')}.</p>}
      {unknown.length > 0 && <p className="studio-rise leading-5 text-slate-400">I did not know: {unknown.join(', ')}.</p>}
      {note && <p className="studio-rise leading-5 text-slate-400">{note}</p>}
      {isLast && ideas.length > 0 && (
        <div className="studio-rise flex flex-wrap gap-1.5 pt-1" style={{ '--i': 3 }}>
          {ideas.map((idea) => (
            <button key={idea} type="button" onClick={() => onSay(capital(idea))} className={chip}>
              {capital(idea)}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const MakerChat = ({ onSay, onPhoto }) => {
  const messages = useMakerStore((state) => state.messages)
  const started = useMakerStore((state) => Boolean(state.piece))
  const photo = usePhotoStore((state) => state.photo)
  const step = usePhotoStore((state) => state.step)
  const [draft, setDraft] = useState('')
  const log = useRef(null)
  const picker = useRef(null)
  const openPicker = () => picker.current.click()

  // the newest words are always in view
  useEffect(() => {
    log.current.scrollTo({ top: log.current.scrollHeight, behavior: messages.length ? 'smooth' : 'auto' })
  }, [messages, photo?.url, step])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={log} aria-live="polite" className="thin-scroll min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-5 sm:px-5">
        {messages.length === 0 && !photo && <Hello onSay={onSay} onPhoto={openPicker} />}
        {messages.map((message, i) =>
          message.who === 'me' ? (
            <div key={message.id} className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-md bg-(image:--brass) p-1.5 text-sm leading-5 font-medium [overflow-wrap:anywhere] text-ink">
              {message.picture && <img src={message.picture} alt="Your picture" className="piece-photo max-h-44 w-full rounded-xl object-contain p-2" />}
              {message.text && <p className="px-2 py-0.5">{message.text}</p>}
            </div>
          ) : (
            <Answer key={message.id} message={message} isLast={i === messages.length - 1} onSay={onSay} />
          ),
        )}
        <PhotoCard />
      </div>

      <SayBox value={draft} onChange={setDraft} onSend={onSay} placeholder={started ? 'Longer, navy velvet' : 'Blue velvet sofa, 7 feet'}>
        <button type="button" onClick={openPicker} aria-label="Start from a photo" title="Start from a photo" className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100">
          <Icon name="camera" className="h-4.5 w-4.5" />
        </button>
      </SayBox>
      <input
        ref={picker}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          if (e.target.files[0]) onPhoto(e.target.files[0])
          e.target.value = ''
        }}
      />
    </div>
  )
}

export default MakerChat
