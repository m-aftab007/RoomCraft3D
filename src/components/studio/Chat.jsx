// The conversation of the Room Designer: the messages and the box to write
// in. The room itself is shown next to it by the page. The editor shows the
// same for the room that is open (components/editor/ArrangePanel.jsx).
//
//   draft, onDraft   the words in the box; the page fills it when a piece in
//                    the room is clicked or something is undone
//   onSay            sends words
//   onPoint          see Answer.jsx
//   hello            what is shown before the first words
//   placeholder      what the empty box says

import { useEffect, useRef } from 'react'
import Answer from './Answer.jsx'
import SayBox from './SayBox.jsx'
import { useDesigner } from '../../store/useDesignerStore.jsx'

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

const Chat = ({ draft, onDraft, onSay, onPoint, hello = <Hello onSay={onSay} />, placeholder }) => {
  const messages = useDesigner((state) => state.messages)
  const busy = useDesigner((state) => state.busy)
  const design = useDesigner((state) => state.design)
  const log = useRef(null)

  // the newest words are always in view
  useEffect(() => {
    log.current.scrollTo({ top: log.current.scrollHeight, behavior: messages.length ? 'smooth' : 'auto' })
  }, [messages, busy])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={log} aria-live="polite" className="thin-scroll min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-5 sm:px-5">
        {messages.length === 0 && hello}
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

      <SayBox value={draft} onChange={onDraft} onSend={onSay} busy={Boolean(busy)} placeholder={placeholder || (design ? 'Say what to change' : 'My room is 12 by 14 feet')} />
    </div>
  )
}

export default Chat
