// One answer in the Room Designer: what was done, the reasons with the real
// distances, and what did not work out. Pointing at a reason marks its piece
// in the room.
//
//   message   { reply, question, answer, failed } from useDesignerStore
//   isLast    only the newest answer offers what to say next
//   onSay     sends the words of a chip
//   onPoint   called with the id of the piece a reason is about, or null

import Icon from '../Icon.jsx'
import useDesignerStore from '../../store/useDesignerStore.jsx'

const Online = ({ message }) => {
  const busy = useDesignerStore((state) => state.busy)
  const askOnline = useDesignerStore((state) => state.askOnline)
  const stop = useDesignerStore((state) => state.stop)
  const { id, answer, failed, reply } = message

  if (answer) {
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-3">
        <p className="mb-1.5 text-xs font-semibold text-slate-400">Google Gemini</p>
        <p className="leading-6 [overflow-wrap:anywhere] whitespace-pre-wrap text-slate-200">{answer}</p>
      </div>
    )
  }
  if (busy === 'ask') {
    return (
      <p className="flex items-center gap-3 text-slate-400" role="status">
        <span className="studio-dots" aria-hidden="true"><span /><span /><span /></span>
        Google Gemini is thinking
        <button type="button" onClick={stop} className="font-medium text-brand-300 hover:text-brand-200">Stop</button>
      </p>
    )
  }
  return (
    <div className="space-y-2.5 rounded-xl border border-slate-700 bg-slate-800/50 p-3">
      <p className="text-slate-300">{failed ? `Google Gemini did not answer. ${failed}` : `This is an open question${reply ? '. There may be more to say about it' : ', so it is one for the online assistant'}.`}</p>
      <button type="button" onClick={() => askOnline(id)} className="rounded-lg bg-brand-500 px-3 py-1.5 font-semibold text-ink transition-colors hover:bg-brand-400">
        {failed ? 'Try again' : 'Ask Google Gemini'}
      </button>
      <p className="text-xs leading-4 text-slate-400">
        18+ only. This shares your question, the room&rsquo;s measurements, its layout review and up to two earlier exchanges with Google Gemini. Free-tier data may be reviewed or used for training. Leave out private details.
      </p>
    </div>
  )
}

const Answer = ({ message, isLast, onSay, onPoint }) => {
  const { reply, question } = message
  const busy = useDesignerStore((state) => state.busy)

  return (
    <div className="space-y-3 text-sm">
      {/* a longer answer, like a tip, is text and no heading */}
      {reply && <p className={'studio-rise ' + (reply.title.length > 110 ? 'leading-6 text-slate-200' : 'text-[0.95rem] leading-6 font-semibold text-slate-50')}>{reply.title}</p>}

      {reply?.points.length > 0 && (
        <ul className="space-y-1.5">
          {reply.points.map(({ key, text }, i) => (
            <li
              key={text}
              style={{ '--i': i + 1 }}
              onMouseEnter={() => onPoint(key || null)}
              onMouseLeave={() => onPoint(null)}
              className="studio-rise -mx-2 flex gap-2.5 rounded-lg px-2 py-1 leading-5 text-slate-300 transition-colors hover:bg-slate-800/70"
            >
              <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-jade-400" />
              {text}
            </li>
          ))}
        </ul>
      )}

      {reply?.notes.map((note, i) => (
        <p key={note} style={{ '--i': reply.points.length + i + 1 }} className="studio-rise leading-5 text-slate-400">
          {note}
        </p>
      ))}
      {reply?.problems.map((problem, i) => (
        <p key={problem} style={{ '--i': reply.points.length + reply.notes.length + i + 1 }} className="studio-rise flex gap-2.5 leading-5 text-amber-300">
          <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
          {problem}
        </p>
      ))}

      {question && <Online message={message} />}

      {isLast && reply?.chips.length > 0 && (
        <div className="studio-rise flex flex-wrap gap-1.5 pt-1" style={{ '--i': reply.points.length + reply.notes.length + 2 }}>
          {reply.chips.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={Boolean(busy)}
              onClick={() => onSay(chip)}
              className="rounded-full border border-brand-500/40 px-3 py-1.5 text-xs font-medium text-brand-300 transition-colors hover:border-brand-400 hover:bg-brand-500/12 disabled:opacity-50"
            >
              {chip}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default Answer
