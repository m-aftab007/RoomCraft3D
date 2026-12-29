// The AI panel at the right side of the editor: a chat about the room, the
// layout check, pictures, and importing a model. The room stays in view beside
// it and can be changed meanwhile.
//
// It stays on the page while it is closed (hidden), so the conversation and the
// pictures are still there when it is opened again. Which tab is open is in the
// editor store, because the buttons in the status bar open it too.

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import Icon from '../Icon.jsx'
import ImageStudio from './ImageStudio.jsx'
import LayoutReview from './LayoutReview.jsx'
import usePanelSpace from '../../hooks/usePanelSpace.jsx'
import { analyze } from '../../canvas/review.jsx'
import { ask, localReview, payload, roomContext } from '../../lib/assistant.jsx'
import useEditorStore from '../../store/useEditorStore.jsx'
import useRoomStore from '../../store/useRoomStore.jsx'
import '../maker/maker.css' // .customise, the place of a panel

const ImportModel = lazy(() => import('./ImportModel.jsx'))
const tabs = ['Chat', 'Check layout', 'Images', 'Import']
const SETTLE = 350 // ms without a change before the room is looked at again
const prompts = ['What should I fix first?', 'Improve walking space', 'Suggest a colour palette']

// The room as it is now, looked at again a moment after the last change. While
// a piece is dragged it changes many times a second.
const useSettledRoom = (open) => {
  const [room, setRoom] = useState(() => useRoomStore.getState())
  useEffect(() => {
    if (!open) return
    let timer = setTimeout(() => setRoom(useRoomStore.getState()), 0)
    const stop = useRoomStore.subscribe((now) => {
      clearTimeout(timer)
      timer = setTimeout(() => setRoom(now), SETTLE)
    })
    return () => {
      clearTimeout(timer)
      stop()
    }
  }, [open])
  const { walls, openings, furniture } = room
  return useMemo(() => analyze({ walls, openings, furniture }), [walls, openings, furniture])
}

export default function Assistant() {
  const tab = useEditorStore((state) => state.assisting)
  const setTab = useEditorStore((state) => state.setAssisting)
  const pieces = useRoomStore((state) => state.furniture.length)
  const panel = usePanelSpace({ fit: true })
  const review = useSettledRoom(tab !== null)
  const log = useRef(null)
  const active = useRef(null)
  const [history,setHistory] = useState([])
  const [draft,setDraft] = useState('')
  const [retry,setRetry] = useState(false)
  const [pending,setPending] = useState('')
  const [error,setError] = useState('')
  const close = () => setTab(null)

  useEffect(() => () => active.current?.abort(), [])
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [history,pending,error,tab])

  async function send(event) {
    event.preventDefault()
    const question = draft.trim()
    if (!question || active.current) return
    // the room may have changed since the last question. Answers about the room
    // as it was then stay readable, but are not sent along any more.
    const context = roomContext(useRoomStore.getState())
    const about = JSON.stringify(context)
    const controller = new AbortController()
    active.current = controller
    const timer = setTimeout(() => controller.abort(), 38000)
    setError('')
    setRetry(false)
    setPending(question)
    try {
      const answer = await ask(payload(context,question,history.filter(old => old.about === about)),controller.signal,()=>setRetry(true))
      if (!controller.signal.aborted) {
        setHistory(old => [...old,{question,answer,about}])
        setDraft('')
      }
    } catch (err) {
      if (active.current === controller) setError(
        (controller.signal.aborted ? 'Chat timed out.' : err instanceof TypeError ? 'Chat connection unavailable.' : err.message)
        + '\n\n' + localReview(context.review))
    } finally {
      clearTimeout(timer)
      if (active.current === controller) {
        active.current = null
        setPending('')
      }
    }
  }

  function stop() {
    active.current?.abort()
    active.current = null
    setPending('')
  }

  const head = 'rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 disabled:opacity-40'

  return (
    // (letters typed here are not shortcuts, and do not walk through the room)
    <aside ref={panel} hidden={tab === null} aria-label="RoomCraft AI" onKeyDown={e => e.target.matches('input, textarea') && e.stopPropagation()}
      className={(tab === null ? 'hidden' : 'flex') + ' customise is-wide absolute z-10 flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900/95 text-sm text-slate-100 shadow-2xl backdrop-blur max-md:h-full'}>
      <header className="flex items-center gap-1 py-2.5 pr-2.5 pl-4">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold">RoomCraft AI</h2>
          <p className="truncate text-xs text-slate-400 tabular-nums">{pieces} {pieces === 1 ? 'item' : 'items'} · {review.score == null ? 'Partial review' : 'Layout ' + review.score + '/100'}</p>
        </div>
        {tab === 'Chat' && history.length > 0 && <button type="button" disabled={!!pending} aria-label="Clear chat" title="Clear chat" className={head}
          onClick={()=>{setHistory([]);setError('');setDraft('')}}><Icon name="trash" className="h-4 w-4" /></button>}
        <button type="button" onClick={close} aria-label="Close" title="Close" className={head}><Icon name="close" className="h-4 w-4" /></button>
      </header>
      <nav aria-label="AI tools" className="flex justify-between border-b border-slate-800 px-4">
        {tabs.map(name => <button type="button" key={name} aria-pressed={tab === name}
          className="-mb-px border-b-2 border-transparent pt-1 pb-2 font-medium text-slate-400 transition-colors hover:text-slate-100 aria-pressed:border-brand-400 aria-pressed:text-brand-300"
          onClick={() => setTab(name)}>{name}</button>)}
      </nav>
      {tab === 'Check layout' && <section className="thin-scroll min-h-0 flex-1 overflow-y-auto p-4"><LayoutReview result={review} /></section>}
      {tab === 'Import' && <Suspense fallback={<p className="p-4">Loading preview…</p>}><ImportModel close={close} /></Suspense>}
      <ImageStudio visible={tab === 'Images'} />
      {tab === 'Chat' && <>
        <section ref={log} aria-live="polite" className="thin-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-4 [overflow-wrap:anywhere]">
          {!history.length && !pending && <><p className="font-medium">What would you like to change about this room?</p>
            <div className="space-y-2">{prompts.map(p=><button type="button" key={p} onClick={()=>setDraft(p)}
              className="flex w-full items-center justify-between rounded-xl border border-slate-700 px-3 py-2.5 text-left text-slate-200 transition-colors hover:border-brand-500/60 hover:bg-brand-500/10">
              {p}<Icon name="chevronRight" className="h-3.5 w-3.5 text-brand-400" /></button>)}</div></>}
          {history.map(({question,answer},i)=><div key={i} className="space-y-3 whitespace-pre-wrap">
            <p className="ml-auto w-fit max-w-[90%] rounded-xl bg-brand-500 px-3 py-2 text-ink">{question}</p>
            <p className="leading-6">{answer}</p>
          </div>)}
          {pending && <p>{retry ? 'Chat interrupted. Retrying once…' : 'Reviewing your room…'} <button type="button" onClick={stop} className="text-brand-300">Cancel</button></p>}
          {error && <p role="alert" className="whitespace-pre-wrap text-amber-300">{error}</p>}
        </section>
        <form onSubmit={send} className="space-y-2 border-t border-slate-800 p-3">
          <div className="flex items-end gap-2 rounded-xl border border-slate-600 bg-slate-950 p-1.5 focus-within:border-brand-500">
            <textarea aria-label="Ask about your room" placeholder="Ask about your room…" rows={2} value={draft} maxLength={600} disabled={!!pending}
              onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{
                if (e.key==='Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  e.currentTarget.form.requestSubmit()
                }
              }} className="block min-w-0 flex-1 resize-none bg-transparent px-2 py-1 outline-none" />
            <button aria-label="Send" title="Send (Enter)" disabled={!!pending || !draft.trim()} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-500 text-ink hover:bg-brand-400 disabled:opacity-40"><Icon name="send" className="h-4 w-4" /></button>
          </div>
          <p className="text-[0.6875rem] leading-4 text-slate-400">18+ only. Send shares your question, room geometry, layout review and up to two prior exchanges with Google Gemini. Free-tier data may be reviewed or used for training. Leave out private details.</p>
        </form>
      </>}
    </aside>
  )
}
