// The conversation of the Image Studio: say what to draw, then what should be
// different. The pictures themselves are in store/useImageStore.jsx, oldest
// first, so the conversation is the list of them, each below all that was
// said for it.
//
//   onFile   called with a picture file of the user's own

import { useEffect, useRef, useState } from 'react'
import Icon from '../Icon.jsx'
import Segmented from '../ui/Segmented.jsx'
import SayBox from './SayBox.jsx'
import useImageStore from '../../store/useImageStore.jsx'
import { ideas } from '../../pictures/words.jsx'

const examples = {
  furniture: [
    'Emerald velvet lounge chair with curved walnut armrests',
    'Low sheesham coffee table with brass corners',
    'Carved wooden bed with a cream padded headboard',
    'Round cane armchair with a mustard cushion',
  ],
  room: [
    'Sunlit reading nook with oak shelves, linen curtains and a deep green lounge chair',
    'TV lounge with a terracotta sofa, a brass floor lamp and plants',
    'Calm bedroom with a walnut bed, white bedding and a cane wardrobe',
    'Drawing room with two cream sofas, a marble coffee table and classic mouldings',
  ],
}
const kinds = [
  { id: 'furniture', label: 'Furniture', icon: 'sofa' },
  { id: 'room', label: 'Room', icon: 'home' },
]
const hints = { change: 'In dark green velvet', furniture: 'Cane chair, cream seat', room: 'Lounge with brick walls' }
const makers = { ours: 'Drawn by FLUX on Cloudflare', space: 'Drawn by an open model on Hugging Face', own: 'Your own picture' }

const Bubble = ({ children }) => (
  <p className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-md bg-(image:--brass) px-3.5 py-2 text-sm leading-5 font-medium [overflow-wrap:anywhere] text-ink">{children}</p>
)

const Hello = ({ mode, onSay, onPicker }) => (
  <div className="flex min-h-full flex-col justify-end gap-4">
    <div>
      <h1 className="text-2xl leading-tight font-bold text-slate-50">What shall I draw?</h1>
      <p className="mt-2 text-sm leading-6 text-slate-400">Describe a piece of furniture or a whole room. Change the picture with more words, then turn it into a 3D model for your plan.</p>
    </div>
    <div key={mode} className="space-y-2">
      {examples[mode].map((text, i) => (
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
    <button type="button" onClick={onPicker} className="flex items-center gap-3 rounded-xl border border-dashed border-slate-600 px-3.5 py-3 text-left transition-colors hover:border-brand-500/70">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-500/15 text-brand-300">
        <Icon name="camera" className="h-4.5 w-4.5" />
      </span>
      <span className="text-sm">
        <span className="block font-semibold text-slate-100">Or change a picture you have</span>
        <span className="block text-xs leading-4 text-slate-400">“The same sofa in green”</span>
      </span>
    </button>
  </div>
)

const PictureChat = ({ onFile }) => {
  const { pictures, chosen, mode, change, busy, problem, say, stop, choose, setMode, setChange } = useImageStore()
  const [draft, setDraft] = useState('')
  const log = useRef(null)
  const picker = useRef(null)
  const openPicker = () => picker.current.click()
  const last = pictures.at(-1)

  // the newest words are always in view
  useEffect(() => {
    log.current.scrollTo({ top: log.current.scrollHeight })
  }, [last?.id, busy?.said, problem, mode])

  // One choice of three: change the picture on the wall, or draw a new one of
  // furniture or of a room
  const ways = pictures.length ? [{ id: 'change', label: 'Change it', icon: 'wand' }, ...kinds] : kinds
  const way = change ? 'change' : mode
  const setWay = (id) => {
    setChange(id === 'change')
    if (id !== 'change') setMode(id)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={log} aria-live="polite" className="thin-scroll min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-5">
        {!pictures.length && !busy && !problem && <Hello mode={mode} onSay={say} onPicker={openPicker} />}
        {pictures.map(({ id, url, said, asked = [said], from }) => (
          <div key={id} className="space-y-2.5">
            {asked.filter(Boolean).map((words, i) => (
              <Bubble key={i}>{words}</Bubble>
            ))}
            <button type="button" onClick={() => choose(id)} aria-pressed={id === chosen} className={'studio-rise flex w-full items-center gap-3 rounded-xl border p-1.5 text-left text-xs transition-colors ' + (id === chosen ? 'border-brand-500/60 bg-brand-500/10' : 'border-transparent hover:border-slate-700')}>
              <img src={url} alt="" loading="lazy" className="h-16 w-16 rounded-lg object-cover" />
              <span className="min-w-0 text-slate-400">
                <span className="block font-medium text-slate-200">{id === chosen ? 'On the wall' : 'Show this one'}</span>
                {makers[from]}
              </span>
            </button>
          </div>
        ))}
        {busy && (
          <div className="space-y-2.5">
            <Bubble>{busy.said}</Bubble>
            <p className="flex items-center gap-3 text-sm text-slate-400">
              <span className="studio-dots" aria-hidden="true"><span /><span /><span /></span>
              Drawing
              <button type="button" onClick={stop} className="text-xs font-medium underline-offset-4 hover:text-slate-100 hover:underline">
                Stop
              </button>
            </p>
          </div>
        )}
        {problem && !busy && (
          <div className="space-y-2.5">
            <Bubble>{problem.said}</Bubble>
            <p role="alert" className="flex gap-2.5 text-sm leading-5 text-amber-300">
              <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
              {problem.text}
            </p>
            <button type="button" onClick={() => say(problem.said)} className="rounded-full border border-brand-500/40 px-3 py-1.5 text-xs font-medium text-brand-300 transition-colors hover:border-brand-400 hover:bg-brand-500/12">
              Try again
            </button>
          </div>
        )}
        {change && !busy && !problem && (
          <div className="studio-rise flex flex-wrap gap-1.5" style={{ '--i': 3 }}>
            {ideas[mode].map((idea) => (
              <button key={idea} type="button" onClick={() => say(idea)} className="rounded-full border border-brand-500/40 px-3 py-1.5 text-xs font-medium text-brand-300 transition-colors hover:border-brand-400 hover:bg-brand-500/12">
                {idea}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-center px-3 pb-1 sm:px-4">
        <Segmented options={ways} value={way} onChange={setWay} label="What the next words are for" />
      </div>
      <SayBox value={draft} onChange={setDraft} onSend={say} busy={Boolean(busy)} placeholder={hints[way]}>
        <button type="button" onClick={openPicker} aria-label="Use a picture of your own" title="Use a picture of your own" className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100">
          <Icon name="camera" className="h-4.5 w-4.5" />
        </button>
      </SayBox>
      <p className="-mt-1 px-4 pb-3 text-[0.7rem] leading-4 text-slate-400 sm:px-5">
        Your words, and the picture when you change one, are sent to Cloudflare, or to Hugging Face when that is busy. Leave out private photos and details.
      </p>
      <input
        ref={picker}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          if (e.target.files[0]) onFile(e.target.files[0])
          e.target.value = ''
        }}
      />
    </div>
  )
}

export default PictureChat
