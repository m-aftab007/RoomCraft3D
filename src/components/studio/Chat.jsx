// The conversation of the Room Designer: the messages and the box to write
// in. The room itself is shown next to it by the page.
//
//   draft, onDraft   the words in the box; the page fills it when a piece in
//                    the room is clicked or something is undone
//   onSay            sends words
//   onPoint          see Answer.jsx

import { useEffect, useRef } from 'react'
import Icon from '../Icon.jsx'
import Answer from './Answer.jsx'
import useSpeech from './useSpeech.jsx'
import useDesignerStore from '../../store/useDesignerStore.jsx'

const examples = [
  'My bedroom is 12 by 14 feet. I want a king bed, a wardrobe and a desk near the window',
  'TV lounge 16 by 20 feet with an L shaped sofa and a 65 inch TV',
  'Drawing room 18x14 with a 7 seater sofa set, classic style',
  'mera kamra 12 by 12 hai, double bed, almari aur study table chahiye',
]

const Hello = ({ onSay }) => (
  <div className="flex min-h-full flex-col justify-end gap-4">
    <div>
      <h1 className="text-2xl leading-tight font-bold text-slate-50">Tell me about your room</h1>
      <p className="mt-2 text-sm leading-6 text-slate-400">
        Say how large it is, what should be in it and what you like. I look for the best place for everything, show it in 3D and tell you why it stands there.
      </p>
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
  </div>
)

const Chat = ({ draft, onDraft, onSay, onPoint }) => {
  const messages = useDesignerStore((state) => state.messages)
  const busy = useDesignerStore((state) => state.busy)
  const design = useDesignerStore((state) => state.design)
  const log = useRef(null)
  const field = useRef(null)
  const { can, listening, toggle } = useSpeech(onDraft)

  // the newest words are always in view
  useEffect(() => {
    log.current.scrollTo({ top: log.current.scrollHeight, behavior: messages.length ? 'smooth' : 'auto' })
  }, [messages, busy])

  // the box grows with what is written in it
  useEffect(() => {
    field.current.style.height = 'auto'
    field.current.style.height = Math.min(field.current.scrollHeight, 150) + 'px'
  }, [draft])

  const submit = (event) => {
    event?.preventDefault()
    if (!draft.trim() || busy) return
    onSay(draft)
    onDraft('')
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={log} aria-live="polite" className="thin-scroll min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-5 sm:px-5">
        {messages.length === 0 && <Hello onSay={onSay} />}
        {messages.map((message, i) =>
          message.who === 'me' ? (
            <p key={message.id} className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-md bg-(image:--brass) px-3.5 py-2 text-sm leading-5 font-medium [overflow-wrap:anywhere] text-ink">
              {message.text}
            </p>
          ) : (
            <Answer key={message.id} message={message} isLast={i === messages.length - 1} onSay={onSay} onPoint={onPoint} />
          ),
        )}
        {busy === 'plan' && (
          <p role="status" className="flex items-center gap-3 text-sm text-slate-400">
            <span className="studio-dots" aria-hidden="true"><span /><span /><span /></span>
            Trying every wall
          </p>
        )}
      </div>

      <form onSubmit={submit} className="border-t border-slate-800 p-3 sm:p-4">
        <div className="flex items-end gap-2 rounded-2xl border border-slate-700 bg-slate-950/60 p-2 transition focus-within:border-brand-500 focus-within:shadow-[0_0_0_4px_rgba(224,156,51,0.18)]">
          <textarea
            ref={field}
            rows={1}
            value={draft}
            maxLength={600}
            onChange={(e) => onDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e)
            }}
            placeholder={listening ? 'I am listening' : design ? 'Say what to change' : 'My room is 12 by 14 feet'}
            aria-label="Your message"
            className="thin-scroll max-h-[150px] flex-1 resize-none bg-transparent px-2 py-1.5 text-sm leading-5 text-slate-100 outline-none placeholder:text-slate-500"
          />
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
          <button disabled={!draft.trim() || Boolean(busy)} aria-label="Send" className="rounded-xl bg-(image:--brass) p-2 text-ink transition hover:bg-(image:--brass-lit) disabled:opacity-35">
            <Icon name="send" className="h-4.5 w-4.5" />
          </button>
        </div>
      </form>
    </div>
  )
}

export default Chat
