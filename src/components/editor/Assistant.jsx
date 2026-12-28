import ImageStudio from './ImageStudio.jsx'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ask, localReview, payload, roomContext } from '../../lib/assistant.jsx'
import useRoomStore from '../../store/useRoomStore.jsx'

const ImportModel = lazy(() => import('./ImportModel.jsx'))
const prompts = ['What should I fix first?', 'Improve walking space', 'Suggest a colour palette']

export default function Assistant({ review }) {
  const [tool, setTool] = useState('Chat')
  const dialog = useRef(null)
  const log = useRef(null)
  const active = useRef(null)
  const [context,setContext] = useState(null)
  const [history,setHistory] = useState([])
  const [draft,setDraft] = useState('')
  const [retry,setRetry] = useState(false)
  const [pending,setPending] = useState('')
  const [error,setError] = useState('')

  useEffect(() => () => active.current?.abort(), [])
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [history,pending,error])

  function open() {
    const next = roomContext(useRoomStore.getState())
    if (JSON.stringify(next) !== JSON.stringify(context)) {
      setHistory([])
      setDraft('')
    }
    setContext(next)
    setError('')
    dialog.current.showModal()
  }

  async function send(event) {
    event.preventDefault()
    const question = draft.trim()
    if (!question || active.current) return
    const controller = new AbortController()
    active.current = controller
    const timer = setTimeout(() => controller.abort(), 38000)
    setError('')
    setRetry(false)
    setPending(question)
    try {
      const answer = await ask(payload(context,question,history),controller.signal,()=>setRetry(true))
      if (!controller.signal.aborted) {
        setHistory(old => [...old,{question,answer}])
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

  return <>
    <button type="button" onClick={open} className="rounded-md bg-brand-500 px-2.5 py-1 font-medium text-ink hover:bg-brand-400">AI assistant</button>
    <dialog ref={dialog} aria-labelledby="assistant-title" onClose={stop} onKeyDown={e=>e.stopPropagation()}
      className="m-auto w-[min(95vw,31rem)] rounded-2xl border border-slate-700 bg-slate-900 text-sm whitespace-normal text-slate-100 shadow-2xl backdrop:bg-black/50">
      <div className="flex max-h-[90dvh] flex-col">
        <header className="flex items-center justify-between border-b border-slate-700 p-4">
          <div><h2 id="assistant-title" className="text-lg font-semibold">RoomCraft AI</h2>
            <p className="text-xs text-slate-400">{context?.furniture.length} {context?.furniture.length === 1 ? 'item' : 'items'} · {context?.review.score == null ? 'Partial review' : 'Layout ' + context.review.score + '/100'}</p></div>
          <div className="flex gap-3 text-xs">
            <button hidden={tool !== 'Chat'} disabled={!!pending} onClick={()=>{setHistory([]);setError('');setDraft('')}}>Clear chat</button>
            <button onClick={()=>dialog.current.close()} className="rounded-md bg-slate-700 px-3 py-2">Close</button>
          </div>
        </header>
        <nav aria-label="Assistant tools" className="flex gap-5 border-b border-slate-700 px-4">
          {['Chat', 'Images', 'Import GLB'].map(name => <button key={name} aria-pressed={tool === name}
            className="border-b-2 border-transparent py-2 font-medium text-slate-400 aria-pressed:border-brand-400 aria-pressed:text-brand-300"
            onClick={() => setTool(name)}>{name}</button>)}
        </nav>
        {tool === 'Import GLB' && <Suspense fallback={<p>Loading preview…</p>}><ImportModel close={() => dialog.current.close()} /></Suspense>}
        <ImageStudio visible={tool === 'Images'} />
        {tool === 'Chat' && <>
        <section ref={log} aria-live="polite" className="min-h-24 space-y-3 overflow-y-auto p-4 [overflow-wrap:anywhere]">
          {!history.length && !pending && <><p>What would you like to change about this room?</p>
            <div className="flex flex-wrap gap-2">{prompts.map(p=><button key={p} onClick={()=>setDraft(p)}
              className="rounded-lg border border-brand-500/40 px-3 py-2 text-xs text-brand-300 hover:bg-brand-500/10">{p}</button>)}</div></>}
          {history.map(({question,answer},i)=><div key={i} className="space-y-3 whitespace-pre-wrap">
            <p className="ml-auto w-fit max-w-[90%] rounded-xl bg-brand-500 px-3 py-2 text-ink">{question}</p>
            <p className="leading-6">{answer}</p>
          </div>)}
          {pending && <p>{retry ? 'Chat interrupted. Retrying once…' : 'Reviewing your room…'} <button onClick={stop} className="text-brand-300">Cancel</button></p>}
          {error && <p role="alert" className="whitespace-pre-wrap text-amber-300">{error}</p>}
        </section>
        <form onSubmit={send} className="space-y-3 border-t border-slate-700 p-4">
          <p className="text-xs leading-4 text-slate-400">18+ only. Send shares your question, room geometry, layout review and up to two prior exchanges with Google Gemini. Free-tier data may be reviewed or used for training. Leave out private details.</p>
          <textarea aria-label="Ask about your room" placeholder="Ask about your room…" value={draft} maxLength={600} disabled={!!pending}
            onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{
              if (e.key==='Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                e.currentTarget.form.requestSubmit()
              }
            }} className="block w-full resize-none rounded-lg border border-slate-600 bg-slate-950 p-3 focus:border-brand-500" />
          <div className="flex items-center justify-between">
            <button type="button" onClick={()=>{dialog.current.close();review()}} className="text-xs text-brand-300">Check layout locally</button>
            <button disabled={!!pending || !draft.trim()} className="rounded-lg bg-brand-500 px-5 py-2 font-medium text-ink disabled:opacity-40">Send</button>
          </div>
        </form>
        </>}
      </div>
    </dialog>
  </>
}
